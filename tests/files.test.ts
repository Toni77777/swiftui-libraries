import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadReadme, readJson } from "../scripts/files.ts";
import { LIST_URL, README_URL } from "../src/catalog/source.ts";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("loadReadme", () => {
  it("loads the README of the public list", async () => {
    const fetch = vi.fn(async (_url: string) => new Response("# List"));
    vi.stubGlobal("fetch", fetch);
    expect(await loadReadme()).toBe("# List");
    expect(fetch.mock.calls[0]![0]).toBe(README_URL);
    expect(README_URL).toBe(
      `${LIST_URL.replace("github.com", "raw.githubusercontent.com")}/HEAD/README.md`,
    );
  });

  it("reads a local file without the network", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const folder = await mkdtemp(join(tmpdir(), "readme-"));
    try {
      const file = join(folder, "README.md");
      await writeFile(file, "# Local");
      expect(await loadReadme(file)).toBe("# Local");
      expect(fetch).not.toHaveBeenCalled();
    } finally {
      await rm(folder, { recursive: true });
    }
  });
});

describe("readJson", () => {
  it("returns null for a file that does not exist yet", async () => {
    expect(await readJson("no-such-file.json")).toBeNull();
  });

  it("does not hide other failures", async () => {
    // A folder, not a file.
    await expect(readJson("")).rejects.toThrow("EISDIR");
  });
});
