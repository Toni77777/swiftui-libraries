import { mapLimited } from "../shared/concurrency.ts";
import { parseGitHubUrl } from "../shared/github.ts";
import { request, type RequestOptions, UnavailableError } from "../shared/http.ts";
import type { Entry, Issue } from "./types.ts";

export type LinkStatus =
  | { status: "ok" }
  | { status: "broken"; reason: string }
  /** The server never gave a clear answer, so the link is not called broken. */
  | { status: "unknown"; reason: string };

const GIT_SUFFIX = ".git/info/refs?service=git-upload-pack";

/**
 * GitHub repositories are checked through the address `git clone` uses. It
 * needs no token and has no API rate limit. It answers 401 or 404 when the
 * repository is deleted or private. Renamed repositories still open under the
 * old address, so they count as working.
 */
export async function checkLink(url: string, options: RequestOptions = {}): Promise<LinkStatus> {
  const github = parseGitHubUrl(url);
  const target = github ? `https://github.com/${github.owner}/${github.repo}${GIT_SUFFIX}` : url;

  const read = ({ ok, status }: Response): LinkStatus => {
    if (ok) return { status: "ok" };
    if (status === 404 || status === 410 || (github && status === 401)) {
      const reason = `HTTP ${status}`;
      return {
        status: "broken",
        reason: github ? `Repository is missing or private (${reason})` : reason,
      };
    }
    throw new Error(`HTTP ${status}`);
  };

  try {
    return await request(target, read, options);
  } catch (error) {
    if (!(error instanceof UnavailableError)) throw error;
    return { status: "unknown", reason: error.reason };
  }
}

/** Returns an issue for each link that does not work, in the order of the entries. */
export async function checkLinks(
  entries: Entry[],
  { concurrency = 8, ...options }: RequestOptions & { concurrency?: number } = {},
): Promise<Issue[]> {
  const issues = await mapLimited(
    entries,
    concurrency,
    async ({ line, category, name, url }): Promise<Issue | null> => {
      const result = await checkLink(url, options);
      if (result.status === "ok") return null;
      const kind = result.status === "broken" ? "broken-link" : "unchecked-link";
      return { kind, line, category, name, url, detail: result.reason };
    },
  );
  return issues.filter((issue) => issue !== null);
}
