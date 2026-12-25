import { siteAddress } from "../../src/site/base-path.ts";
import { categoryPath } from "../../src/site/model/categories.ts";
import { cards, expect, pagedCategories, shownUrls, test } from "./site.ts";

const category = pagedCategories[0]!;
const heading = `SwiftUI ${category.name} libraries`;

test("opens from the home page and leads back", async ({ page }) => {
  const links = page.getByRole("region", { name: "Compare by category" }).getByRole("link");
  await expect(links).toHaveCount(pagedCategories.length);
  await links.filter({ hasText: category.name }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();

  await page
    .getByRole("navigation", { name: "Breadcrumb" })
    .getByRole("link", { name: "All libraries" })
    .click();
  await expect(page.getByRole("searchbox")).toBeVisible();
});

test("every category page has its libraries in the HTML and names its address", async ({
  request,
  page,
}) => {
  const { SITE_ORIGIN, SITE_BASE_PATH } = process.env;
  for (const { name, slug, libraries } of pagedCategories) {
    const response = await request.get(`./category/${slug}/`);
    expect(response.ok()).toBe(true);
    const sent = await page.evaluate((html) => {
      const parsed = new DOMParser().parseFromString(html, "text/html");
      const urls = (selector: string) =>
        [...parsed.querySelectorAll(selector)].map((link) => link.getAttribute("href") ?? "");
      return {
        heading: parsed.querySelector("h1")?.textContent,
        cards: urls("article h3 a").toSorted(),
        rows: urls("tbody th a").toSorted(),
        canonical: urls('link[rel="canonical"]'),
        pictures: parsed.querySelectorAll('meta[property="og:image"]').length,
      };
    }, await response.text());
    const expected = libraries.map(({ url }) => url).toSorted();
    expect(sent).toEqual({
      heading: `SwiftUI ${name} libraries`,
      cards: expected,
      rows: expected,
      canonical: [siteAddress(SITE_ORIGIN, SITE_BASE_PATH, categoryPath(slug))],
      pictures: 1,
    });
  }
});

test("the cards and the table have the same order", async ({ page }) => {
  await page.goto(`./category/${category.slug}/`);
  await expect(cards(page)).toHaveCount(category.libraries.length);
  const rows = page.getByRole("table").locator("tbody th a");
  expect(await rows.evaluateAll((links) => links.map((link) => link.getAttribute("href")))).toEqual(
    await shownUrls(page),
  );
});

test("only the table scrolls sideways on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`./category/${category.slug}/`);
  const overflow = (selector: string) =>
    page.locator(selector).evaluate((element) => element.scrollWidth - element.clientWidth);
  expect(await overflow("html")).toBe(0);
  expect(await overflow(".scroll")).toBeGreaterThan(0);
});
