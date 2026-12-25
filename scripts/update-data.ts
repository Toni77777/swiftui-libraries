import { buildSiteData, indexLibraries } from "../src/catalog/build.ts";
import type { Catalog, SiteData } from "../src/catalog/types.ts";
import { fetchPreviews } from "../src/preview/fetch.ts";
import { parseOverrides, type PreviewOverrides } from "../src/preview/overrides.ts";
import { urlKey } from "../src/shared/github.ts";
import type { Failure } from "../src/shared/http.ts";
import { fetchRepoStats } from "../src/stats/github.ts";
import { readJson, writeJson } from "./files.ts";

function warnAbout(failures: Failure[], kept: string): void {
  for (const { url, reason } of failures) console.warn(`${url}: ${reason}, ${kept} kept`);
}

async function loadStats(urls: string[], token: string) {
  const { stats, platforms, failures, platformFailures } = await fetchRepoStats(urls, { token });

  console.log(`${stats.size} repositories updated, ${failures.length} failed`);
  warnAbout(failures, "previous values");
  const declared = [...platforms.values()].filter((list) => list?.length).length;
  console.log(
    `${declared} libraries with platforms, ${platforms.size - declared} without, ` +
      `${platformFailures.length} failed`,
  );
  warnAbout(platformFailures, "previous platforms");

  if (stats.size === 0) throw new Error("GitHub returned no data, data/data.json is unchanged");
  return { stats, platforms };
}

async function loadPreviews(urls: string[], previous: SiteData | null) {
  const known = new Map<string, string>();
  for (const [key, { preview }] of indexLibraries(previous)) {
    if (preview) known.set(key, preview);
  }
  const { previews, failures } = await fetchPreviews(urls, { known });

  const found = [...previews.values()].filter((preview) => preview !== null).length;
  console.log(
    `${found} previews found, ${previews.size - found} libraries without one, ` +
      `${failures.length} failed`,
  );
  warnAbout(failures, "previous preview");
  return previews;
}

function warnAboutUnusedOverrides(overrides: PreviewOverrides, urls: string[]): void {
  const listed = new Set(urls.map(urlKey));
  for (const key of overrides.keys()) {
    if (!listed.has(key)) console.warn(`preview-overrides.json: ${key} is not in the catalog`);
  }
}

const token = process.env.GITHUB_TOKEN;
if (!token) throw new Error("Set GITHUB_TOKEN, the GitHub GraphQL API needs it");

const catalog = await readJson<Catalog>("libraries.json");
if (!catalog) throw new Error("data/libraries.json is missing, run `npm run parse` first");
const overrides = parseOverrides((await readJson("preview-overrides.json")) ?? {});
const previous = await readJson<SiteData>("data.json");
const urls = catalog.categories.flatMap(({ libraries }) => libraries.map(({ url }) => url));

warnAboutUnusedOverrides(overrides, urls);
const { stats, platforms } = await loadStats(urls, token);
const previews = await loadPreviews(urls, previous);

const fresh = { stats, platforms, previews, overrides };
await writeJson("data.json", buildSiteData(catalog, fresh, previous, new Date()));
