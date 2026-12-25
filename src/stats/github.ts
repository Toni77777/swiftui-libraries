import type { Platform, RepoStats } from "../catalog/types.ts";
import { listRepos, type RepoLink } from "../shared/github.ts";
import { type Failure, request, type RequestOptions, UnavailableError } from "../shared/http.ts";
import { parsePlatforms } from "./manifest.ts";

const ENDPOINT = "https://api.github.com/graphql";

export interface StatsOptions extends RequestOptions {
  token: string;
  batchSize?: number;
}

export interface StatsResult {
  /** Keyed by `urlKey`. */
  stats: Map<string, RepoStats>;
  /**
   * Keyed by `urlKey`. Null when the repository has no Package.swift. A library is
   * missing here when its Package.swift could not be loaded or read.
   */
  platforms: Map<string, Platform[] | null>;
  failures: Failure[];
  platformFailures: Failure[];
}

interface RepositoryNode {
  stargazerCount: number;
  licenseInfo: { spdxId: string | null } | null;
  defaultBranchRef: { target: { committedDate?: string } | null } | null;
  /** Null without a Package.swift. The text is null when GitHub takes the file for a binary one. */
  manifest: { text?: string | null; isTruncated?: boolean } | null;
}

interface GraphQLError {
  message: string;
  path?: (string | number)[];
}

interface GraphQLResponse {
  data?: Record<string, RepositoryNode | null> | null;
  errors?: GraphQLError[];
}

function buildQuery(count: number): string {
  const indexes = Array.from({ length: count }, (_, i) => i);
  const variables = indexes.map((i) => `$o${i}: String!, $n${i}: String!`).join(", ");
  const fields = indexes.map((i) => `r${i}: repository(owner: $o${i}, name: $n${i}) { ...stats }`);
  return `query (${variables}) {
  ${fields.join("\n  ")}
}
fragment stats on Repository {
  stargazerCount
  licenseInfo { spdxId }
  defaultBranchRef { target { ... on Commit { committedDate } } }
  manifest: object(expression: "HEAD:Package.swift") { ... on Blob { text isTruncated } }
}`;
}

function toStats({ stargazerCount, licenseInfo, defaultBranchRef }: RepositoryNode): RepoStats {
  const spdxId = licenseInfo?.spdxId;
  return {
    stars: stargazerCount,
    lastCommitAt: defaultBranchRef?.target?.committedDate ?? null,
    license: licenseInfo ? (spdxId && spdxId !== "NOASSERTION" ? spdxId : "Other") : null,
  };
}

/** Null when there is no Package.swift, undefined when it can't be read. */
function readPlatforms({ manifest }: RepositoryNode): Platform[] | null | undefined {
  if (manifest === null) return null;
  if (typeof manifest?.text !== "string" || manifest.isTruncated) return undefined;
  return parsePlatforms(manifest.text) ?? undefined;
}

/** Throws `UnavailableError` when GitHub gave no data, e.g. because of the rate limit. */
function requestBatch(batch: RepoLink[], options: StatsOptions): Promise<GraphQLResponse> {
  const variables = Object.fromEntries(
    batch.flatMap(({ repo: { owner, repo } }, i) => [
      [`o${i}`, owner],
      [`n${i}`, repo],
    ]),
  );
  return request(
    ENDPOINT,
    async (response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      // Rate limits also arrive with HTTP 200, but without data.
      const result = (await response.json()) as GraphQLResponse;
      if (!result.data) throw new Error(result.errors?.[0]?.message ?? "Empty response");
      return result;
    },
    { retryDelayMs: 5000, timeoutMs: 30_000, ...options },
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${options.token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ query: buildQuery(batch.length), variables }),
    },
  );
}

/** Puts the answer about one repository into the result. `errors` are only about it. */
function addRepository(
  result: StatsResult,
  { key, url }: RepoLink,
  node: RepositoryNode | null | undefined,
  errors: GraphQLError[],
): void {
  if (!node) {
    result.failures.push({ url, reason: errors[0]?.message ?? "No data" });
    return;
  }
  result.stats.set(key, toStats(node));

  // A field that failed is null too, and only its error tells it from a missing file.
  const error = errors.find(({ path }) => path?.[1] === "manifest");
  const platforms = error ? undefined : readPlatforms(node);
  if (platforms === undefined) {
    const reason = error?.message ?? "Package.swift can't be read";
    result.platformFailures.push({ url, reason });
  } else {
    result.platforms.set(key, platforms);
  }
}

/**
 * Loads stars, last commit, license and platforms for GitHub links, many repositories per
 * request. One failed repository or batch does not stop the others. Links
 * outside GitHub are skipped.
 */
export async function fetchRepoStats(urls: string[], options: StatsOptions): Promise<StatsResult> {
  const { batchSize = 50 } = options;
  const repos = listRepos(urls);
  const result: StatsResult = {
    stats: new Map(),
    platforms: new Map(),
    failures: [],
    platformFailures: [],
  };

  for (let start = 0; start < repos.length; start += batchSize) {
    const batch = repos.slice(start, start + batchSize);
    try {
      const { data, errors = [] } = await requestBatch(batch, options);
      batch.forEach((link, i) => {
        const alias = `r${i}`;
        const ownErrors = errors.filter(({ path }) => path?.[0] === alias);
        addRepository(result, link, data?.[alias], ownErrors);
      });
    } catch (error) {
      if (!(error instanceof UnavailableError)) throw error;
      const { reason } = error;
      result.failures.push(...batch.map(({ url }) => ({ url, reason })));
    }
  }
  return result;
}
