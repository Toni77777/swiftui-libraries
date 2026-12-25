import { describe, expect, it } from "vitest";
import { parseReadme, slugify } from "../src/readme/parse.ts";

const README = `# Awesome SwiftUI Libraries

[![Twitter](https://img.shields.io/badge/twitter-blue)](https://twitter.com/x)

## Do you know a cool SwiftUI library? Welcome to contribute!

### Content
- [Alert](#Alert)
- [Bezier Path](#Bezier-Path)

## Alert
[scroll to top](#readme)
- [AlertToast](https://github.com/elai950/AlertToast) - Create Apple-like alerts & toasts
- [SPAlert](https://github.com/ivanvorobei/SPAlert) - Native alert - with presets

## Bezier-Path 
[scroll to top](#readme)
- [SwiftUI-bez](https://github.com/kieranb662/SwiftUI-bez) - Utilities for bezier curves 
`;

describe("parseReadme", () => {
  it("returns categories with their libraries in README order", () => {
    expect(parseReadme(README).catalog).toEqual({
      categories: [
        {
          name: "Alert",
          slug: "alert",
          libraries: [
            {
              name: "AlertToast",
              url: "https://github.com/elai950/AlertToast",
              description: "Create Apple-like alerts & toasts",
            },
            {
              name: "SPAlert",
              url: "https://github.com/ivanvorobei/SPAlert",
              description: "Native alert - with presets",
            },
          ],
        },
        {
          name: "Bezier Path",
          slug: "bezier-path",
          libraries: [
            {
              name: "SwiftUI-bez",
              url: "https://github.com/kieranb662/SwiftUI-bez",
              description: "Utilities for bezier curves",
            },
          ],
        },
      ],
    });
  });

  it("records the README line and category of each library", () => {
    const { entries, issues } = parseReadme(README);
    expect(entries.map((e) => [e.name, e.category, e.line])).toEqual([
      ["AlertToast", "Alert", 13],
      ["SPAlert", "Alert", 14],
      ["SwiftUI-bez", "Bezier Path", 18],
    ]);
    expect(issues).toEqual([]);
  });

  it("reads a file that starts with a byte order mark", () => {
    const { catalog } = parseReadme("\uFEFF## Menu\n- [A](https://github.com/a/a) - One");
    expect(catalog.categories).toMatchObject([{ name: "Menu", libraries: [{ name: "A" }] }]);
  });

  it("reads Windows line endings", () => {
    const crlf = README.replaceAll("\n", "\r\n");
    expect(parseReadme(crlf).catalog).toEqual(parseReadme(README).catalog);
  });

  it("keeps brackets inside names and links", () => {
    const { entries } = parseReadme(
      "## Sheet\n- [BottomSheet (Lucas)](https://example.com/a_(b)) - Sheet (iOS)",
    );
    expect(entries[0]).toMatchObject({
      name: "BottomSheet (Lucas)",
      url: "https://example.com/a_(b)",
      description: "Sheet (iOS)",
    });
  });

  it("reports a list line it cannot read", () => {
    const { catalog, issues } = parseReadme(
      "## Menu\n- [Good](https://github.com/a/good) - Fine\n- Broken https://github.com/a/b",
    );
    expect(catalog.categories[0]!.libraries).toHaveLength(1);
    expect(issues).toMatchObject([
      { kind: "unparsed-line", line: 3, category: "Menu", detail: "- Broken https://github.com/a/b" },
    ]);
  });

  it("keeps a library without a description and reports it", () => {
    const { entries, issues } = parseReadme("## Menu\n- [Menu](https://github.com/a/menu)");
    expect(entries[0]).toMatchObject({ name: "Menu", description: "" });
    expect(issues).toMatchObject([{ kind: "missing-description", line: 2, name: "Menu" }]);
  });

  it("merges a category that appears twice", () => {
    const { catalog } = parseReadme(
      "## Map\n- [A](https://github.com/a/a) - A\n## Web\n- [B](https://github.com/b/b) - B\n## Map\n- [C](https://github.com/c/c) - C",
    );
    expect(catalog.categories.map((c) => [c.slug, c.libraries.length])).toEqual([
      ["map", 2],
      ["web", 1],
    ]);
  });
});

describe("slugify", () => {
  it.each([
    ["Chart", "chart"],
    ["TabBar and Tabs", "tabbar-and-tabs"],
    ["Whats-New ", "whats-new"],
  ])("%s -> %s", (name, slug) => {
    expect(slugify(name)).toBe(slug);
  });
});
