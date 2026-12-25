import { describe, expect, it, vi } from "vitest";
import overridesFile from "../data/preview-overrides.json";
import { findCandidates, resolveImageUrl } from "../src/preview/candidates.ts";
import { fetchPreviews, isDemoSize } from "../src/preview/fetch.ts";
import { readImageSize } from "../src/preview/image.ts";
import { loadImageSize } from "../src/preview/load.ts";
import { parseOverrides } from "../src/preview/overrides.ts";

const repo = { owner: "a", repo: "Menu", isRoot: true };
const RAW = "https://raw.githubusercontent.com/a/Menu/HEAD";
const urls = (markdown: string) => findCandidates(markdown, repo).map(({ url }) => url);

describe("resolveImageUrl", () => {
  it.each([
    ["docs/demo.gif", `${RAW}/docs/demo.gif`],
    ["./docs/demo.gif", `${RAW}/docs/demo.gif`],
    ["/docs/demo.gif", `${RAW}/docs/demo.gif`],
    [
      "https://github.com/a/Menu/blob/main/demo.gif?raw=true",
      "https://raw.githubusercontent.com/a/Menu/main/demo.gif",
    ],
    [
      "https://github.com/a/Menu/raw/main/demo.gif",
      "https://raw.githubusercontent.com/a/Menu/main/demo.gif",
    ],
    [
      "https://github.com/user-attachments/assets/1234",
      "https://github.com/user-attachments/assets/1234",
    ],
    ["http://example.com/a.png?x=1&amp;y=2", "https://example.com/a.png?x=1&y=2"],
    ["https://example.com/a.png#gh-light-mode-only", "https://example.com/a.png"],
    ["data:image/png;base64,AAAA", null],
  ])("%s -> %s", (source, url) => {
    expect(resolveImageUrl(source, repo)).toBe(url);
  });
});

describe("findCandidates", () => {
  it("reads every way to put a picture into a README, in reading order", () => {
    expect(
      urls(`
![Demo](one.png "Title")
[![Demo](two.png)](https://example.com)
<p align="center"><img width="300" src='three.gif' alt="Demo"></p>
![Demo][Four]
![](<with space.png>)
![](six(1).png)

[four]: four.png
`),
    ).toEqual(
      ["one.png", "two.png", "three.gif", "four.png", "with%20space.png", "six(1).png"].map(
        (file) => `${RAW}/${file}`,
      ),
    );
  });

  it("skips badges, logos and buttons", () => {
    expect(
      urls(`
![Swift](https://img.shields.io/badge/swift-orange.png)
![CI](https://github.com/a/Menu/actions/workflows/ci.yml/badge.svg)
![Project logo](images/header.png)
![](images/AppIcon@2x.png)
![](images/menu_banner.png)
![Menu Hero](images/menu.png)
![](https://developer.apple.com/assets/elements/icons/swiftui/swiftui-96x96_2x.png)
![Buy me a coffee](https://example.com/button.png)
![Demo](images/demo.gif)
`),
    ).toEqual([`${RAW}/images/demo.gif`]);
  });

  it("does not take a word inside another word for a logo", () => {
    expect(urls("![](catalogo.png) ![](silicon.png)")).toHaveLength(2);
  });

  it("accepts a stray % in the name of a file", () => {
    expect(urls("![](https://example.com/100%.png)")).toEqual(["https://example.com/100%.png"]);
  });

  it("skips a picture without an address", () => {
    expect(urls('<img alt="Demo"> ![Demo][nowhere]')).toEqual([]);
  });

  it("ignores comments and code", () => {
    expect(
      urls("<!-- ![](a.png) -->\n```md\n![](b.png)\n```\nUse `![](c.png)`\n\n![](d.png)"),
    ).toEqual([`${RAW}/d.png`]);
  });
});

const png = (width: number, height: number) => {
  const view = new DataView(new ArrayBuffer(33));
  [0x89, 0x50, 0x4e, 0x47].forEach((byte, i) => view.setUint8(i, byte));
  view.setUint32(16, width);
  view.setUint32(20, height);
  return new Uint8Array(view.buffer);
};
const ascii = (text: string) => [...text].map((char) => char.charCodeAt(0));

describe("readImageSize", () => {
  it.each([
    ["PNG", png(640, 480)],
    ["GIF", Uint8Array.from([...ascii("GIF89a"), 0x80, 2, 0xe0, 1])],
    [
      "JPEG with a block before the size",
      Uint8Array.from([
        0xff, 0xd8, 0xff, 0xe1, 0, 4, 9, 9, 0xff, 0xc2, 0, 17, 8, 1, 0xe0, 2, 0x80, 3,
      ]),
    ],
    [
      "WebP",
      Uint8Array.from([
        ...ascii("RIFF"), 0, 0, 0, 0, ...ascii("WEBPVP8X"), 10, 0, 0, 0, 2, 0, 0, 0, 0x7f, 2, 0,
        0xdf, 1, 0,
      ]),
    ],
    [
      "AVIF",
      Uint8Array.from([
        0, 0, 0, 16, ...ascii("ftypavif"), 0, 0, 0, 0, 0, 0, 0, 20, ...ascii("ispe"), 0, 0, 0, 0,
        0, 0, 2, 0x80, 0, 0, 1, 0xe0,
      ]),
    ],
    [
      "JPEG with a Huffman table and padding before the size",
      Uint8Array.from([
        0xff, 0xd8, 0xff, 0xc4, 0, 4, 9, 9, 0xff, 0xff, 0xff, 0xc0, 0, 17, 8, 1, 0xe0, 2, 0x80, 3,
      ]),
    ],
    [
      "lossy WebP",
      Uint8Array.from([
        ...ascii("RIFF"), 0, 0, 0, 0, ...ascii("WEBPVP8 "), 0, 0, 0, 0, 0, 0, 0, 0x9d, 1, 0x2a,
        // The two highest bits are the scale, not the size.
        0x80, 0x42, 0xe0, 0x81,
      ]),
    ],
    [
      "lossless WebP",
      Uint8Array.from([
        ...ascii("RIFF"), 0, 0, 0, 0, ...ascii("WEBPVP8L"), 0, 0, 0, 0, 0x2f, 0x7f, 0xc2, 0x77, 0,
      ]),
    ],
    [
      "AVIF with a thumbnail",
      Uint8Array.from([
        0, 0, 0, 16, ...ascii("ftypavif"), 0, 0, 0, 0,
        0, 0, 0, 20, ...ascii("ispe"), 0, 0, 0, 0, 0, 0, 2, 0x80, 0, 0, 1, 0xe0,
        0, 0, 0, 20, ...ascii("ispe"), 0, 0, 0, 0, 0, 0, 0, 160, 0, 0, 0, 120,
      ]),
    ],
  ])("reads %s", (_, bytes) => {
    expect(readImageSize(bytes)).toEqual({ width: 640, height: 480 });
  });

  it("returns null for a JPEG with something else in place of the size", () => {
    expect(readImageSize(Uint8Array.from([0xff, 0xd8, 0xff, 0xe1, 0, 4, 9, 9, 0, 0]))).toBeNull();
  });

  it("returns null for other files and for a cut one", () => {
    expect(readImageSize(Uint8Array.from(ascii("<html><body>Not found</body></html>")))).toBeNull();
    expect(readImageSize(png(640, 480).subarray(0, 18))).toBeNull();
    expect(readImageSize(new Uint8Array())).toBeNull();
  });
});

describe("isDemoSize", () => {
  it.each([
    [96, 96, false],
    [217, 40, false],
    [1200, 100, false],
    [390, 844, true],
    [600, 120, true],
  ])("%i x %i -> %s", (width, height, demo) => {
    expect(isDemoSize({ width, height })).toBe(demo);
  });
});

describe("loadImageSize", () => {
  const PICTURE = "https://example.com/demo.png";

  it("stops the download once the size is known", async () => {
    const cancel = vi.fn();
    const start = (stream: ReadableStreamDefaultController) => {
      // The size stands in the second part.
      stream.enqueue(png(640, 480).subarray(0, 18));
      stream.enqueue(png(640, 480).subarray(18));
    };
    const fetch = async () => new Response(new ReadableStream({ start, cancel }));
    expect(await loadImageSize(PICTURE, { fetch })).toEqual({ width: 640, height: 480 });
    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it("gives up on a long file that is not a picture", async () => {
    const pull = vi.fn((stream: ReadableStreamDefaultController) => {
      stream.enqueue(new Uint8Array(100 * 1024));
    });
    const fetch = async () => new Response(new ReadableStream({ pull }));
    expect(await loadImageSize(PICTURE, { fetch })).toBeNull();
    // 256 KB are three parts, one more may be on its way.
    expect(pull.mock.calls.length).toBeLessThanOrEqual(4);
  });
});

describe("fetchPreviews", () => {
  const link = "https://github.com/a/Menu";
  const key = "github.com/a/menu";
  /** Serves the given addresses and answers 404 to the others. A number is an HTTP status. */
  const serve = (files: Record<string, string | Uint8Array<ArrayBuffer> | number>) =>
    vi.fn<typeof globalThis.fetch>(async (input) => {
      const file = files[String(input)] ?? 404;
      return typeof file === "number"
        ? new Response(null, { status: file })
        : new Response(file);
    });
  const run = (files: Parameters<typeof serve>[0], known?: Map<string, string>, links = [link]) =>
    fetchPreviews(links, { fetch: serve(files), known, attempts: 2, retryDelayMs: 0 });

  it("takes the first picture that loads and is large enough", async () => {
    const { previews, failures } = await run({
      [`${RAW}/README.md`]: "![](gone.png) ![](page.png) ![](tiny.png) ![](demo.png) ![](b.png)",
      [`${RAW}/page.png`]: "<html></html>",
      [`${RAW}/tiny.png`]: png(90, 20),
      [`${RAW}/demo.png`]: png(640, 480),
      [`${RAW}/b.png`]: png(640, 480),
    });
    expect(previews.get(key)).toBe(`${RAW}/demo.png`);
    expect(failures).toEqual([]);
  });

  it("says null when the README has no suitable picture or there is no README", async () => {
    expect((await run({ [`${RAW}/README.md`]: "Text" })).previews.get(key)).toBeNull();
    expect((await run({})).previews.get(key)).toBeNull();
  });

  it("finds a README under another name", async () => {
    const files = { [`${RAW}/readme.md`]: "![](a.png)", [`${RAW}/a.png`]: png(640, 480) };
    expect((await run(files)).previews.get(key)).toBe(`${RAW}/a.png`);
  });

  it("gives no answer when the README did not load", async () => {
    for (const status of [429, 503]) {
      const { previews, failures } = await run({ [`${RAW}/README.md`]: status });
      expect(previews.has(key)).toBe(false);
      expect(failures).toEqual([
        { url: link, reason: `${RAW}/README.md: HTTP ${status}` },
      ]);
    }
  });

  describe("when a picture did not load", () => {
    const files = {
      [`${RAW}/README.md`]: "![](a.png) ![](b.png)",
      [`${RAW}/a.png`]: 503,
      [`${RAW}/b.png`]: png(640, 480),
    };

    it("keeps the earlier preview", async () => {
      const { previews, failures } = await run(files, new Map([[key, `${RAW}/a.png`]]));
      expect(previews.has(key)).toBe(false);
      expect(failures).toHaveLength(1);
    });

    it("takes the next picture if there was none, or if it left the README", async () => {
      expect((await run(files)).previews.get(key)).toBe(`${RAW}/b.png`);
      const known = new Map([[key, `${RAW}/removed.png`]]);
      expect((await run(files, known)).previews.get(key)).toBe(`${RAW}/b.png`);
    });

    it("gives no answer if nothing else fits", async () => {
      const { previews } = await run({ ...files, [`${RAW}/b.png`]: 404 });
      expect(previews.has(key)).toBe(false);
    });
  });

  it("skips a picture that many libraries share", async () => {
    const shared = "https://example.com/our-company.png";
    const names = ["x", "y", "z"];
    const raw = (name: string) => `https://raw.githubusercontent.com/a/${name}/HEAD`;
    const { previews } = await run(
      {
        [shared]: png(640, 480),
        ...Object.fromEntries(
          names.flatMap((name) => [
            [`${raw(name)}/README.md`, `![](${shared}) ![](demo.png)`],
            [`${raw(name)}/demo.png`, png(640, 480)],
          ]),
        ),
      },
      undefined,
      names.map((name) => `https://github.com/a/${name}`),
    );
    expect([...previews.values()]).toEqual(names.map((name) => `${raw(name)}/demo.png`));
  });
});

describe("parseOverrides", () => {
  it("accepts an address or null", () => {
    expect(
      parseOverrides({
        "https://github.com/A/Menu": "https://example.com/a.png",
        "https://github.com/a/b": null,
      }),
    ).toEqual(
      new Map([
        ["github.com/a/menu", "https://example.com/a.png"],
        ["github.com/a/b", null],
      ]),
    );
  });

  it.each([
    [[]],
    [{ Menu: null }],
    [{ "https://github.com/a/b": false }],
    [{ "https://github.com/a/b": "http://example.com/a.png" }],
  ])("rejects %j", (json) => {
    expect(() => parseOverrides(json)).toThrow("preview-overrides.json");
  });

  it("accepts data/preview-overrides.json", () => {
    expect(() => parseOverrides(overridesFile)).not.toThrow();
  });
});
