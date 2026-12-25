import { describe, expect, it } from "vitest";
import { parseGitHubUrl } from "../src/shared/github.ts";
import type { Entry } from "../src/readme/types.ts";
import { nameMatchesRepo, validateEntries } from "../src/readme/validate.ts";

const entry = (name: string, url: string, line = 1): Entry => ({
  name,
  url,
  line,
  description: "",
  category: "Test",
});

describe("nameMatchesRepo", () => {
  // Real pairs from the list.
  it.each([
    ["AlertToast", "elai950/AlertToast"],
    ["swiftui-animations", "amosgyamfi/swiftui-animation-library"],
    ["NavigationTransitions", "davdroman/swiftui-navigation-transitions"],
    ["ExodeUI", "exodeUI/exode-swift"],
    ["ECWeekView", "EvanCooper9/swift-week-view"],
    ["MijickCamera", "Mijick/Camera"],
    ["ColorPickerRing", "hendriku/ColorPicker"],
    ["fredyshox/PageView", "fredyshox/PageView"],
    ["CarBode", "heart/CarBode-Barcode-Scanner-For-SwiftUI"],
    ["BottomSheet (LucasMucGH)", "LucasMucGH/BottomSheet"],
    ["ExytePopupView", "exyte/PopupView"],
  ])("accepts %s for %s", (name, path) => {
    const [owner, repo] = path.split("/");
    expect(nameMatchesRepo(name, owner!, repo!)).toBe(true);
  });

  // Only words that say nothing about the library.
  it.each([
    ["SwiftUI Library", "someone/swiftui-kit"],
  ])("accepts %s for %s", (name, path) => {
    const [owner, repo] = path.split("/");
    expect(nameMatchesRepo(name, owner!, repo!)).toBe(true);
  });

  it.each([
    ["ZeplinPreviewSwiftUI", "eDeniska/figma-preview-swiftui"],
    ["CodeScanner", "eDeniska/zeplin-preview-swiftui"],
    ["SwiftUICharts", "someone/SwiftUICalendar"],
    ["SwiftUI", "someone/ios-lib"],
  ])("rejects %s for %s", (name, path) => {
    const [owner, repo] = path.split("/");
    expect(nameMatchesRepo(name, owner!, repo!)).toBe(false);
  });
});

describe("validateEntries", () => {
  it("accepts a correct entry", () => {
    expect(validateEntries([entry("Rings", "https://github.com/chenhaiteng/Rings")])).toEqual([]);
  });

  it("reports a link to a file inside the repository", () => {
    expect(
      validateEntries([entry("Paths", "https://github.com/a/paths/blob/master/Package.swift")]),
    ).toMatchObject([{ kind: "not-repository-root" }]);
  });

  it("reports the second of two equal links, ignoring case and .git", () => {
    const issues = validateEntries([
      entry("Menu", "https://github.com/A/Menu", 5),
      entry("Menu", "https://github.com/a/menu.git/", 9),
    ]);
    expect(issues).toMatchObject([
      { kind: "duplicate-url", line: 9, detail: "Same link as Menu on line 5" },
    ]);
  });

  it("does not compare names for links outside GitHub", () => {
    expect(validateEntries([entry("Anything", "https://example.com/lib")])).toEqual([]);
  });
});

describe("parseGitHubUrl", () => {
  it("returns null for other sites and profile links", () => {
    expect(parseGitHubUrl("https://gitlab.com/a/b")).toBeNull();
    expect(parseGitHubUrl("https://github.com/a")).toBeNull();
    expect(parseGitHubUrl("not a url")).toBeNull();
  });
});
