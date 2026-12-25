import { mapLimited } from "../shared/concurrency.ts";
import { listRepos } from "../shared/github.ts";
import { type Failure, type RequestOptions, UnavailableError } from "../shared/http.ts";
import { findCandidates } from "./candidates.ts";
import type { ImageSize } from "./image.ts";
import { loadImageSize, loadReadme } from "./load.ts";

/** A picture that stands in this many READMEs is the author's banner, not a demo. */
const SHARED_BY = 3;

export interface PreviewOptions extends RequestOptions {
  /** Previews found earlier, keyed by `urlKey`. They stay while a failure hides the answer. */
  known?: Map<string, string>;
  concurrency?: number;
}

export interface PreviewResult {
  /**
   * Keyed by `urlKey`. Null when the README was read and has no suitable picture.
   * A library is missing here when a failure left the answer unknown.
   */
  previews: Map<string, string | null>;
  failures: Failure[];
}

/** Badges are low, separators and banners are very wide. */
export function isDemoSize({ width, height }: ImageSize): boolean {
  return width >= 120 && height >= 60 && width / height <= 6;
}

/** Pictures that stand in the READMEs of many libraries. */
function findShared(readmes: { pictures: string[] }[]): Set<string> {
  const uses = new Map<string, number>();
  for (const { pictures } of readmes) {
    for (const url of pictures) uses.set(url, (uses.get(url) ?? 0) + 1);
  }
  return new Set([...uses].filter(([, count]) => count >= SHARED_BY).map(([url]) => url));
}

/**
 * Returns the first picture that loads and has the size of a demo, null when there is none.
 * Throws `UnavailableError` when a failure left the answer unknown. With `strict` the first
 * failure ends the search, otherwise the next picture is better than none.
 */
async function pickPicture(
  pictures: string[],
  strict: boolean,
  options: RequestOptions,
): Promise<string | null> {
  let failure: UnavailableError | null = null;
  for (const url of pictures) {
    try {
      const size = await loadImageSize(url, options);
      if (size && isDemoSize(size)) return url;
    } catch (error) {
      if (strict || !(error instanceof UnavailableError)) throw error;
      failure = error;
    }
  }
  if (failure) throw failure;
  return null;
}

/**
 * Finds a preview for each GitHub link: the first picture of its README that is
 * not a badge, a logo or a banner, and that really loads.
 */
export async function fetchPreviews(
  urls: string[],
  { known, concurrency = 8, ...options }: PreviewOptions = {},
): Promise<PreviewResult> {
  const previews: PreviewResult["previews"] = new Map();
  const failures: Failure[] = [];

  /** Runs `step` for each item. An item whose data is unavailable goes to `failures`. */
  const forEachAvailable = <T extends { url: string }>(
    items: T[],
    step: (item: T) => Promise<void>,
  ) =>
    mapLimited(items, concurrency, async (item) => {
      try {
        await step(item);
      } catch (error) {
        if (!(error instanceof UnavailableError)) throw error;
        failures.push({ url: item.url, reason: error.message });
      }
    });

  // All READMEs come first: only together they show which pictures are shared.
  const readmes: { key: string; url: string; pictures: string[] }[] = [];
  await forEachAvailable(listRepos(urls), async ({ key, url, repo }) => {
    const candidates = findCandidates(await loadReadme(repo, options), repo);
    readmes.push({ key, url, pictures: candidates.map((candidate) => candidate.url) });
  });

  const shared = findShared(readmes);
  await forEachAvailable(readmes, async ({ key, pictures }) => {
    const before = known?.get(key);
    const strict = before !== undefined && pictures.includes(before);
    const own = pictures.filter((url) => !shared.has(url));
    previews.set(key, await pickPicture(own, strict, options));
  });
  return { previews, failures };
}
