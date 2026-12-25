import { describe, expect, it } from "vitest";
import { countLibraries, excludeProblemEntries } from "../src/readme/exclude.ts";
import { parseReadme } from "../src/readme/parse.ts";
import type { Entry, IssueKind } from "../src/readme/types.ts";
import { validateEntries } from "../src/readme/validate.ts";

const issue = (kind: IssueKind, { line, category, name, url }: Entry) => ({
  kind,
  line,
  category,
  name,
  url,
  detail: "",
});

describe("excludeProblemEntries", () => {
  const { catalog, entries } = parseReadme(
    `## Menu
- [Menu](https://github.com/a/menu) - Menu
- [SideMenu](https://github.com/a/side-menu) - Side menu
## Map
- [Map](https://github.com/a/map) - Map`,
  );
  const menu = entries[0]!;
  const map = entries[2]!;

  it.each<IssueKind>(["name-mismatch", "not-repository-root", "broken-link"])(
    "leaves out an entry with %s",
    (kind) => {
      const result = excludeProblemEntries(catalog, [issue(kind, menu)]);
      expect(result.categories[0]!.libraries.map((l) => l.name)).toEqual(["SideMenu"]);
      expect(countLibraries(result)).toBe(2);
    },
  );

  it.each<IssueKind>(["unchecked-link", "missing-description", "duplicate-url"])(
    "keeps an entry with %s",
    (kind) => {
      expect(excludeProblemEntries(catalog, [issue(kind, menu)])).toEqual(catalog);
    },
  );

  it("drops a category with no libraries left", () => {
    const result = excludeProblemEntries(catalog, [issue("broken-link", map)]);
    expect(result.categories.map((c) => c.slug)).toEqual(["menu"]);
  });

  it("leaves out only the wrong one of two entries with the same link", () => {
    const readme = parseReadme(`## Preview
- [FigmaPreviewSwiftUI](https://github.com/eDeniska/figma-preview-swiftui) - Figma
- [ZeplinPreviewSwiftUI](https://github.com/eDeniska/figma-preview-swiftui) - Zeplin`);
    const result = excludeProblemEntries(readme.catalog, validateEntries(readme.entries));
    expect(result.categories[0]!.libraries.map((l) => l.name)).toEqual(["FigmaPreviewSwiftUI"]);
  });
});
