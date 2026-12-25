import { describe, expect, it, vi } from "vitest";
import { buildSiteData, type FreshData } from "../src/catalog/build.ts";
import type { RepoStats } from "../src/catalog/types.ts";
import { fetchRepoStats } from "../src/stats/github.ts";
import { parsePlatforms } from "../src/stats/manifest.ts";

const node = (stars: number, spdxId: string | null = "MIT") => ({
  stargazerCount: stars,
  licenseInfo: { spdxId },
  defaultBranchRef: { target: { committedDate: "2026-01-02T03:04:05Z" } },
  manifest: null,
});
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const mockFetch = () => vi.fn<typeof globalThis.fetch>();
const options = { token: "t", retryDelayMs: 0 };

describe("fetchRepoStats", () => {
  it("reads stars, last commit and license", async () => {
    const fetch = mockFetch().mockResolvedValueOnce(json({ data: { r0: node(7) } }));
    const { stats, failures } = await fetchRepoStats(["https://github.com/A/Menu"], {
      ...options,
      fetch,
    });
    expect(failures).toEqual([]);
    expect(stats.get("github.com/a/menu")).toEqual({
      stars: 7,
      lastCommitAt: "2026-01-02T03:04:05Z",
      license: "MIT",
    });
    const body = JSON.parse(String(fetch.mock.calls[0]![1]!.body));
    expect(body.variables).toEqual({ o0: "A", n0: "Menu" });
  });

  it("tells an unknown license from a missing one, and accepts an empty repository", async () => {
    const empty = { stargazerCount: 0, licenseInfo: null, defaultBranchRef: null, manifest: null };
    const fetch = mockFetch().mockResolvedValueOnce(
      json({ data: { r0: node(1, "NOASSERTION"), r1: empty } }),
    );
    const { stats } = await fetchRepoStats(["https://github.com/a/a", "https://github.com/a/b"], {
      ...options,
      fetch,
    });
    expect(stats.get("github.com/a/a")!.license).toBe("Other");
    expect(stats.get("github.com/a/b")).toEqual({ stars: 0, lastCommitAt: null, license: null });
  });

  it("splits into batches, asks for equal links once and skips other sites", async () => {
    const fetch = mockFetch().mockImplementation(async () =>
      json({ data: { r0: node(1), r1: node(2) } }),
    );
    const { stats, failures } = await fetchRepoStats(
      [
        "https://github.com/a/a",
        "https://github.com/A/a.git",
        "https://example.com/x",
        "https://github.com/a/b",
        "https://github.com/a/c",
      ],
      { ...options, fetch, batchSize: 2 },
    );
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(stats.size).toBe(3);
    expect(failures).toEqual([]);
  });

  it("reports one missing repository and keeps the rest of the batch", async () => {
    const fetch = mockFetch().mockResolvedValueOnce(
      json({ data: { r0: null, r1: node(2) }, errors: [{ message: "Not found", path: ["r0"] }] }),
    );
    const { stats, failures } = await fetchRepoStats(
      ["https://github.com/a/a", "https://github.com/a/b"],
      { ...options, fetch },
    );
    expect(stats.size).toBe(1);
    expect(failures).toEqual([{ url: "https://github.com/a/a", reason: "Not found" }]);
  });

  it("retries a temporary failure", async () => {
    const fetch = mockFetch()
      .mockResolvedValueOnce(json({}, 502))
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(json({ data: { r0: node(1) } }));
    const { stats } = await fetchRepoStats(["https://github.com/a/a"], { ...options, fetch });
    expect(stats.size).toBe(1);
  });

  it("goes on with the next batch when the rate limit stops one", async () => {
    const limited = () => json({ errors: [{ message: "API rate limit exceeded" }] });
    const fetch = mockFetch()
      .mockResolvedValueOnce(limited())
      .mockResolvedValueOnce(limited())
      .mockResolvedValueOnce(json({ data: { r0: node(2) } }));
    const { stats, failures } = await fetchRepoStats(
      ["https://github.com/a/a", "https://github.com/a/b"],
      { ...options, fetch, batchSize: 1, attempts: 2 },
    );
    expect([...stats.keys()]).toEqual(["github.com/a/b"]);
    expect(failures).toEqual([
      { url: "https://github.com/a/a", reason: "API rate limit exceeded" },
    ]);
  });
});

describe("platforms", () => {
  const load = async (manifest: unknown, errors: unknown[] = []) => {
    const data = { r0: { ...node(1), manifest } };
    const fetch = mockFetch().mockResolvedValueOnce(json({ data, errors }));
    return fetchRepoStats(["https://github.com/a/a"], { ...options, fetch });
  };
  const key = "github.com/a/a";

  it("reads them from Package.swift", async () => {
    const text = "let package = Package(platforms: [.iOS(.v15)])";
    const { platforms, platformFailures } = await load({ text, isTruncated: false });
    expect(platforms.get(key)).toEqual([{ name: "iOS", minVersion: "15" }]);
    expect(platformFailures).toEqual([]);
  });

  it("tells a missing Package.swift from one that did not load or can't be read", async () => {
    expect((await load(null)).platforms.get(key)).toBeNull();

    const failed = await load(null, [{ message: "Timeout", path: ["r0", "manifest"] }]);
    expect(failed.stats.has(key)).toBe(true);
    expect(failed.platforms.has(key)).toBe(false);
    expect(failed.platformFailures).toEqual([{ url: "https://github.com/a/a", reason: "Timeout" }]);

    for (const manifest of [
      { text: null },
      { text: "let package = Package(", isTruncated: true },
      { text: "let package = Package(platforms: supported)", isTruncated: false },
    ]) {
      const { platforms, platformFailures } = await load(manifest);
      expect(platforms.has(key)).toBe(false);
      expect(platformFailures).toHaveLength(1);
    }
  });
});

describe("parsePlatforms", () => {
  const parse = (list: string) => parsePlatforms(`let package = Package(name: "A", ${list})`);

  it("reads every way to write a version, in the order of the site", () => {
    expect(
      parse(`platforms: [
        .macCatalyst("13.0"), .visionOS(.v1), .watchOS("6.2"), .tvOS(.v13),
        .macOS(SupportedPlatform.MacOSVersion.v10_15), .iOS(.v13),
      ]`),
    ).toEqual([
      { name: "iOS", minVersion: "13" },
      { name: "macOS", minVersion: "10.15" },
      { name: "tvOS", minVersion: "13" },
      { name: "watchOS", minVersion: "6.2" },
      { name: "visionOS", minVersion: "1" },
      { name: "Mac Catalyst", minVersion: "13" },
    ]);
  });

  it("skips comments, but not addresses in strings", () => {
    expect(
      parse(`url: "https://a.b", platforms: [
        .iOS(.v14), // .tvOS(.v14),
        /* .macOS(.v11) */
      ]`),
    ).toEqual([{ name: "iOS", minVersion: "14" }]);
  });

  it("does not take the condition of a target for the list", () => {
    const target = 'targets: [.target(name: "A", condition: .when(platforms: [.macOS]))]';
    expect(parse(target)).toEqual([]);
    expect(parse(`${target}, platforms: [.iOS(.v13)]`)).toEqual([
      { name: "iOS", minVersion: "13" },
    ]);
  });

  it("gives null for a list it can't read", () => {
    expect(parse("platforms: supported")).toBeNull();
    expect(parse("platforms: [minimum]")).toBeNull();
    expect(parsePlatforms("404: Not Found")).toBeNull();
  });
});

describe("buildSiteData", () => {
  const now = new Date("2026-12-25T00:00:00Z");
  const library = { name: "Menu", url: "https://github.com/a/menu", description: "Menu" };
  const catalog = { categories: [{ name: "Menu", slug: "menu", libraries: [library] }] };
  const stats = (stars: number): RepoStats => ({ stars, lastCommitAt: null, license: "MIT" });
  const key = "github.com/a/menu";
  const nothing = { stats: new Map(), platforms: new Map(), previews: new Map(), overrides: new Map() };
  const fresh = (stars: number) => ({ ...nothing, stats: new Map([[key, stats(stars)]]) });

  it("adds stats to each library", () => {
    expect(buildSiteData(catalog, fresh(5), null, now)).toEqual({
      updatedAt: "2026-12-25T00:00:00.000Z",
      categories: [
        {
          name: "Menu",
          slug: "menu",
          libraries: [{ ...library, github: stats(5), platforms: null, preview: null }],
        },
      ],
    });
  });

  it("keeps previous values when GitHub did not answer", () => {
    const previous = buildSiteData(catalog, fresh(5), null, now);
    const next = buildSiteData(catalog, nothing, previous, now);
    expect(next.categories[0]!.libraries[0]!.github).toEqual(stats(5));
  });

  it("keeps a new library even without stats", () => {
    const next = buildSiteData(catalog, nothing, null, now);
    expect(next.categories[0]!.libraries[0]).toEqual({
      ...library,
      github: null,
      platforms: null,
      preview: null,
    });
  });

  it("keeps the previous platforms only when Package.swift gave no answer", () => {
    const iOS = [{ name: "iOS", minVersion: "15" }];
    const previous = buildSiteData(
      catalog,
      { ...nothing, platforms: new Map([[key, iOS]]) },
      null,
      now,
    );
    const next = (platforms: FreshData["platforms"]) =>
      buildSiteData(catalog, { ...nothing, platforms }, previous, now).categories[0]!.libraries[0]!
        .platforms;
    expect(next(new Map())).toEqual(iOS);
    expect(next(new Map([[key, []]]))).toEqual([]);
    expect(next(new Map([[key, null]]))).toBeNull();
  });

  describe("preview", () => {
    const old = "https://example.com/old.gif";
    const found = "https://example.com/new.gif";
    const before = buildSiteData(
      catalog,
      { ...nothing, previews: new Map([[key, old]]) },
      null,
      now,
    );
    const next = (data: Partial<FreshData>) =>
      buildSiteData(catalog, { ...nothing, ...data }, before, now).categories[0]!.libraries[0]!
        .preview;

    it("keeps the previous one when the README or the picture did not load", () => {
      expect(next({})).toBe(old);
    });

    it("follows the README when it was read", () => {
      expect(next({ previews: new Map([[key, found]]) })).toBe(found);
      expect(next({ previews: new Map([[key, null]]) })).toBeNull();
    });

    it("lets a manual choice win, also when it turns the preview off", () => {
      const previews = new Map([[key, found]]);
      expect(next({ previews, overrides: new Map([[key, "https://example.com/m.png"]]) })).toBe(
        "https://example.com/m.png",
      );
      expect(next({ previews, overrides: new Map([[key, null]]) })).toBeNull();
      expect(next({ overrides: new Map([[key, null]]) })).toBeNull();
    });
  });
});
