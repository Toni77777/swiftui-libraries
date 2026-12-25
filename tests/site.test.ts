import { describe, expect, it } from "vitest";
import data from "../data/data.json";
import placeholders from "../design/placeholders.json";
import type { SiteData, SiteLibrary } from "../src/catalog/types.ts";
import { normalizeBasePath, siteAddress } from "../src/site/base-path.ts";
import { activityOf } from "../src/site/model/activity.ts";
import { toCards } from "../src/site/model/cards.ts";
import { categoryCards, highlights, pagedChips, toChips } from "../src/site/model/categories.ts";
import { formatDay, formatMonth, formatStars, minimumIos, platformBadge } from "../src/site/model/format.ts";
import { type Filters, NO_FILTERS, isFiltered, selectCards, toFilterOptions } from "../src/site/model/select.ts";
import { isStatic } from "../src/site/still.ts";

const library = (
  name: string,
  description: string,
  stats: [stars: number, lastCommitAt: string | null] | null,
): SiteLibrary => ({
  name,
  url: `https://github.com/a/${name}`,
  description,
  github: stats && { stars: stats[0], lastCommitAt: stats[1], license: "MIT" },
  platforms: null,
  preview: null,
});

const site: SiteData = {
  updatedAt: "2026-12-25T03:17:42.000Z",
  categories: [
    { name: "Map", slug: "map", libraries: [library("Atlas", "Offline tiles", null)] },
    {
      name: "Chart",
      slug: "chart",
      libraries: [
        library("bars", "Bar charts with animation", [10, "2026-05-01T00:00:00Z"]),
        library("Lines", "Line charts", [900, "2024-01-01T00:00:00Z"]),
      ],
    },
    { name: "Menu", slug: "menu", libraries: [library("Drawer", "Side menu", [50, null])] },
  ],
};

const select = (filters: Partial<Filters>) =>
  selectCards(toCards(site), { ...NO_FILTERS, ...filters }).map(
    (card) => card.name,
  );

describe("selectCards", () => {
  it("searches in the name, category and description", () => {
    expect(select({ query: "ATLAS" })).toEqual(["Atlas"]);
    expect(select({ query: "menu" })).toEqual(["Drawer"]);
    expect(select({ query: "tiles" })).toEqual(["Atlas"]);
  });

  it("needs every word of the query, in any order", () => {
    expect(select({ query: "  animation chart " })).toEqual(["bars"]);
    expect(select({ query: "animation tiles" })).toEqual([]);
  });

  it("combines the search with a category", () => {
    expect(select({ category: "chart" })).toEqual(["Lines", "bars"]);
    expect(select({ category: "chart", query: "tiles" })).toEqual([]);
  });

  it("sorts by stars, last commit and name, with missing values last", () => {
    expect(select({ sort: "stars" })).toEqual(["Lines", "Drawer", "bars", "Atlas"]);
    expect(select({ sort: "updated" })).toEqual(["bars", "Lines", "Atlas", "Drawer"]);
    expect(select({ sort: "name" })).toEqual(["Atlas", "bars", "Drawer", "Lines"]);
  });
});

describe("filters by state, platform and minimum iOS", () => {
  const on = (name: string, platforms: SiteLibrary["platforms"]): SiteLibrary => ({
    ...library(name, "", null),
    platforms,
  });
  const cards = toCards({
    ...site,
    categories: [
      ...site.categories,
      {
        name: "Text",
        slug: "text",
        libraries: [
          on("Old", [{ name: "iOS", minVersion: "9" }, { name: "macOS", minVersion: "10.15" }]),
          on("Middle", [{ name: "iOS", minVersion: "15.4" }, { name: "tvOS", minVersion: "15" }]),
          on("New", [{ name: "iOS", minVersion: "26" }, { name: "macOS", minVersion: "26" }]),
          on("Mac", [{ name: "macOS", minVersion: "14" }]),
          on("AnyVersion", [{ name: "iOS", minVersion: null }]),
          on("Empty", []),
        ],
      },
    ],
  });
  const names = (filters: Partial<Filters>) =>
    selectCards(cards, { ...NO_FILTERS, sort: "name", ...filters }).map(({ name }) => name);

  it("keeps one state and leaves out libraries whose state is not known", () => {
    expect(names({ activity: "Active" })).toEqual(["bars"]);
    expect(names({ activity: "Quiet" })).toEqual([]);
    expect(names({ activity: "Unmaintained" })).toEqual(["Lines"]);
  });

  it("keeps libraries that list the platform", () => {
    expect(names({ platform: "macOS" })).toEqual(["Mac", "New", "Old"]);
    expect(names({ platform: "tvOS" })).toEqual(["Middle"]);
  });

  it("keeps libraries whose minimum iOS is the chosen version or lower", () => {
    expect(names({ ios: "13" })).toEqual(["Old"]);
    expect(names({ ios: "15" })).toEqual(["Old"]);
    expect(names({ ios: "15.4" })).toEqual(["Middle", "Old"]);
    expect(names({ ios: "26" })).toEqual(["Middle", "New", "Old"]);
  });

  it("combines the filters", () => {
    expect(names({ platform: "macOS", ios: "18" })).toEqual(["Old"]);
    expect(names({ category: "chart", activity: "Active", query: "bar" })).toEqual(["bars"]);
    expect(names({ activity: "Active", platform: "macOS" })).toEqual([]);
  });

  it("offers only values from the data, versions in the order of numbers", () => {
    expect(toFilterOptions(cards)).toEqual({
      platforms: ["iOS", "macOS", "tvOS"],
      iosVersions: ["13", "15.4", "26"],
    });
  });

  it("knows when a filter is on", () => {
    expect(isFiltered({ ...NO_FILTERS, query: "  ", sort: "name" })).toBe(false);
    for (const one of [{ query: "a" }, { category: "map" }, { activity: "Quiet" }, { platform: "iOS" }, { ios: "15" }] as const) {
      expect(isFiltered({ ...NO_FILTERS, ...one })).toBe(true);
    }
  });
});

describe("toCards", () => {
  it("takes the category from the list and leaves unknown values empty", () => {
    expect(toCards(site)[0]).toEqual({
      id: "map Atlas https://github.com/a/Atlas",
      name: "Atlas",
      url: "https://github.com/a/Atlas",
      description: "Offline tiles",
      category: "Map",
      categorySlug: "map",
      stars: null,
      lastCommitAt: null,
      activity: null,
      platforms: [],
      license: null,
      preview: null,
    });
  });
});

describe("activityOf", () => {
  it.each([
    ["2026-12-25T00:00:00Z", "Active"],
    ["2025-12-25T03:00:00Z", "Active"],
    ["2025-12-25T02:59:59Z", "Quiet"],
    ["2024-12-25T03:00:00Z", "Quiet"],
    ["2024-12-25T02:59:59Z", "Unmaintained"],
    // A commit made after the data was collected, or with a wrong clock.
    ["2027-01-01T00:00:00Z", "Active"],
    [null, null],
  ])("last commit %s -> %s", (lastCommitAt, activity) => {
    expect(activityOf(lastCommitAt, "2026-12-25T03:00:00Z")).toBe(activity);
  });

  it("is counted from the date of the data", () => {
    const activity = Object.fromEntries(toCards(site).map((card) => [card.name, card.activity]));
    expect(activity).toEqual({ Atlas: null, bars: "Active", Lines: "Unmaintained", Drawer: null });
  });
});

describe("isStatic", () => {
  it.each([
    ["demo.png", true],
    ["demo.JPG?raw=true", true],
    ["demo.avif#1", true],
    ["demo.gif", false],
    ["demo.webp", false],
    // The format is not known.
    ["user-attachments/assets/1234", false],
    ["png/demo", false],
  ])("%s -> %s", (file, result) => {
    expect(isStatic(`https://example.com/${file}`)).toBe(result);
  });
});

describe("toChips", () => {
  it("puts the largest categories first and keeps the order of equal ones", () => {
    expect(toChips(site)).toEqual([
      { name: "Chart", slug: "chart", count: 2 },
      { name: "Map", slug: "map", count: 1 },
      { name: "Menu", slug: "menu", count: 1 },
    ]);
  });
});

describe("pagedChips", () => {
  it("leaves out categories with fewer than four libraries", () => {
    const four = ["a", "b", "c", "d"].map((name) => library(name, "", null));
    const categories = [
      { name: "Three", slug: "three", libraries: four.slice(1) },
      { name: "Four", slug: "four", libraries: four },
    ];
    expect(pagedChips({ ...site, categories })).toEqual([{ name: "Four", slug: "four", count: 4 }]);
  });
});

describe("categoryCards", () => {
  it("takes one category, most stars first", () => {
    expect(categoryCards(site, "chart").map(({ name }) => name)).toEqual(["Lines", "bars"]);
  });
});

describe("highlights", () => {
  it("names the most popular and the most recently updated library", () => {
    expect(highlights(categoryCards(site, "chart"))).toBe(
      "Lines has the most stars, bars has the latest commit.",
    );
  });

  it("does not repeat the name and leaves out what is unknown", () => {
    const [lines] = categoryCards(site, "chart");
    expect(highlights([lines!])).toBe("Lines has the most stars and the latest commit.");
    expect(highlights(categoryCards(site, "menu"))).toBe("Drawer has the most stars.");
    expect(highlights(categoryCards(site, "map"))).toBe("");
  });
});

describe("minimumIos", () => {
  it("gives the version of iOS, not older than SwiftUI", () => {
    expect(minimumIos([{ name: "macOS", minVersion: "14" }, { name: "iOS", minVersion: "16" }])).toBe("16+");
    expect(minimumIos([{ name: "iOS", minVersion: "11" }])).toBe("13+");
    expect(minimumIos([{ name: "macOS", minVersion: "14" }])).toBeNull();
    expect(minimumIos([{ name: "iOS", minVersion: null }])).toBeNull();
  });
});

describe("formatting", () => {
  it.each([
    [0, "0"],
    [999, "999"],
    [1000, "1k"],
    [8214, "8.2k"],
    [12040, "12k"],
  ])("shows %i stars as %s", (stars, text) => {
    expect(formatStars(stars)).toBe(text);
  });

  it("shows the month in UTC", () => {
    expect(formatMonth("2026-08-31T23:30:00Z")).toBe("Aug 2026");
    expect(formatDay("2026-08-31T23:30:00Z")).toBe("Aug 31, 2026");
  });
});

describe("platformBadge", () => {
  it("shows the minimum version only on iOS and keeps every version in the hint", () => {
    expect(platformBadge({ name: "iOS", minVersion: "15" })).toEqual({
      label: "iOS 15+",
      hint: "iOS 15 or later, from Package.swift",
    });
    expect(platformBadge({ name: "macOS", minVersion: "10.15" })).toEqual({
      label: "macOS",
      hint: "macOS 10.15 or later, from Package.swift",
    });
    expect(platformBadge({ name: "iOS", minVersion: null }).label).toBe("iOS");
  });

  it("raises a version older than SwiftUI to the first one that has it", () => {
    expect(platformBadge({ name: "iOS", minVersion: "8" })).toEqual({
      label: "iOS 13+",
      hint: "iOS 13 or later, the first with SwiftUI",
    });
    const hint = (name: string, minVersion: string) => platformBadge({ name, minVersion }).hint;
    expect(hint("macOS", "10.13")).toBe("macOS 10.15 or later, the first with SwiftUI");
    expect(hint("macOS", "11")).toBe("macOS 11 or later, from Package.swift");
    expect(hint("watchOS", "6.2")).toBe("watchOS 6.2 or later, from Package.swift");
    expect(hint("visionOS", "1")).toBe("visionOS 1 or later, from Package.swift");
  });
});

describe("normalizeBasePath", () => {
  it.each([
    [undefined, ""],
    ["", ""],
    ["/", ""],
    ["repo", "/repo"],
    ["/repo/", "/repo"],
  ])("%s -> %s", (value, path) => {
    expect(normalizeBasePath(value)).toBe(path);
  });
});

describe("data/data.json", () => {
  it("gives every card its own id", () => {
    const ids = toCards(data).map((card) => card.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("design/placeholders.json", () => {
  it("has a drawing for every art name it uses", () => {
    const names = Object.values(placeholders.categories).map(({ art }) => art);
    expect(names.filter((name) => !(name in placeholders.art))).toEqual([]);
  });
});

describe("siteAddress", () => {
  it.each([
    ["https://owner.github.io", "/repository", "https://owner.github.io/repository/"],
    ["https://example.com", "", "https://example.com/"],
    ["", undefined, "http://localhost:3000/"],
    [undefined, "repository/", "http://localhost:3000/repository/"],
  ])("joins %j and %j", (origin, basePath, address) => {
    expect(siteAddress(origin, basePath)).toBe(address);
  });

  it("adds the path of a page", () => {
    expect(siteAddress("https://owner.github.io", "/repository", "/category/chart/")).toBe(
      "https://owner.github.io/repository/category/chart/",
    );
  });
});
