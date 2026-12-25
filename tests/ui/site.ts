import { test as base, expect, type Page } from "@playwright/test";
import data from "../../data/data.json" with { type: "json" };
import type { SiteCategory, SiteData, SiteLibrary } from "../../src/catalog/types.ts";

export { expect };

const site: SiteData = data;

/** Largest first, like on the page. */
export const categories = site.categories.toSorted(
  (a, b) => b.libraries.length - a.libraries.length,
);
/** Those with a page of their own. */
export const pagedCategories = categories.filter((category) => category.libraries.length >= 4);
export const libraries = site.categories.flatMap((category) => category.libraries);

/**
 * The first library that fits. A link may stand in two categories, such libraries are left
 * out: a test could not tell their cards apart.
 */
export function findLibrary(fits: (library: SiteLibrary) => boolean = () => true): SiteLibrary {
  const library = libraries.find(
    (one) => fits(one) && libraries.filter(({ url }) => url === one.url).length === 1,
  );
  if (!library) throw new Error("data/data.json has no such library");
  return library;
}

/** The page is open and works. Requests to other sites fail, a test may answer them itself. */
export const test = base.extend({
  page: async ({ page, baseURL }, provide) => {
    const errors: Error[] = [];
    page.on("pageerror", (error) => errors.push(error));
    const { origin } = new URL(baseURL!);
    await page.route(
      (url) => url.origin !== origin,
      (route) => route.abort(),
    );
    await page.goto("./");
    // The markup is there before its scripts. A click that comes earlier would be lost.
    await page.waitForFunction(() => {
      const input = document.querySelector("#q");
      return input !== null && Object.keys(input).some((key) => key.startsWith("__reactProps"));
    });
    await provide(page);
    expect(errors).toEqual([]);
  },
});

export const searchField = (page: Page) => page.getByRole("searchbox", { name: "Search libraries" });
export const categoryFilter = (page: Page) => page.getByRole("group", { name: "Categories" });
export const chipOf = (page: Page, { name, libraries: { length } }: SiteCategory) =>
  categoryFilter(page).getByRole("button", { name: `${name} ${length}`, exact: true });
export const cards = (page: Page) => page.getByRole("article");

export const cardOf = (page: Page, { url }: Pick<SiteLibrary, "url">) =>
  cards(page).filter({ has: page.locator(`h3 a[href="${url}"]`) });

/** Links of the cards, in the order of the page. */
export const shownUrls = (page: Page) =>
  cards(page)
    .locator("h3 a")
    .evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""));

/** Checks the line above the cards, and that there are as many cards as it says. */
export async function expectCount(page: Page, count: number): Promise<void> {
  await expect(page.getByText(`${count} of ${libraries.length} libraries`, { exact: true })).toBeVisible();
  await expect(cards(page)).toHaveCount(count);
}
