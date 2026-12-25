import { describe, expect, it, vi } from "vitest";
import { checkLink, checkLinks } from "../src/readme/links.ts";
import type { Entry } from "../src/readme/types.ts";

const respond = (...statuses: number[]) => {
  const fetch = vi.fn<typeof globalThis.fetch>();
  for (const status of statuses) fetch.mockResolvedValueOnce(new Response("", { status }));
  return fetch;
};
const REPO = "https://github.com/a/b";

describe("checkLink", () => {
  it("checks a GitHub repository through its git address", async () => {
    const fetch = respond(200);
    expect(await checkLink(`${REPO}/blob/main/Package.swift`, { fetch })).toEqual({ status: "ok" });
    expect(fetch.mock.calls[0]![0]).toBe(
      "https://github.com/a/b.git/info/refs?service=git-upload-pack",
    );
  });

  it.each([401, 404])("calls a repository broken on HTTP %i, without retrying", async (status) => {
    const fetch = respond(status);
    expect(await checkLink(REPO, { fetch })).toMatchObject({ status: "broken" });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("retries a temporary failure", async () => {
    const fetch = respond(503, 200);
    expect(await checkLink(REPO, { fetch, retryDelayMs: 0 })).toEqual({ status: "ok" });
  });

  it("does not call a link broken when the server is unavailable", async () => {
    const fetch = respond(429, 503, 503);
    expect(await checkLink(REPO, { fetch, retryDelayMs: 0 })).toEqual({
      status: "unknown",
      reason: "HTTP 503",
    });
  });

  it("does not call a link broken on a network error", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockRejectedValue(new Error("offline"));
    expect(await checkLink(REPO, { fetch, retryDelayMs: 0 })).toEqual({
      status: "unknown",
      reason: "offline",
    });
  });

  it("calls a page of another site broken when it is gone", async () => {
    expect(await checkLink("https://example.com/x", { fetch: respond(410) })).toEqual({
      status: "broken",
      reason: "HTTP 410",
    });
  });

  it("requests other sites directly and does not treat 401 as missing", async () => {
    const fetch = respond(401);
    expect(await checkLink("https://example.com/x", { fetch, attempts: 1 })).toMatchObject({
      status: "unknown",
    });
    expect(fetch.mock.calls[0]![0]).toBe("https://example.com/x");
  });
});

describe("checkLinks", () => {
  it("marks a link the server gave no answer about as unchecked", async () => {
    const entry = { name: "Menu", url: REPO, description: "", category: "Test", line: 7 };
    expect(await checkLinks([entry], { fetch: respond(503), attempts: 1 })).toEqual([
      { kind: "unchecked-link", line: 7, category: "Test", name: "Menu", url: REPO, detail: "HTTP 503" },
    ]);
  });

  it("returns only problem links, in README order", async () => {
    const entries = ["ok", "gone", "ok2", "gone2"].map(
      (name, index): Entry => ({
        name,
        url: `https://github.com/a/${name}`,
        description: "",
        category: "Test",
        line: index + 1,
      }),
    );
    const fetch = vi.fn<typeof globalThis.fetch>(
      async (url) => new Response("", { status: String(url).includes("gone") ? 404 : 200 }),
    );
    const issues = await checkLinks(entries, { fetch, concurrency: 2 });
    expect(issues.map((i) => [i.kind, i.name])).toEqual([
      ["broken-link", "gone"],
      ["broken-link", "gone2"],
    ]);
  });
});
