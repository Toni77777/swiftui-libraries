import type { Page } from "@playwright/test";
import { cardOf, expect, findLibrary, searchField, test } from "./site.ts";

const GIF = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");

const library = findLibrary(({ preview }) => preview !== null);
const pictureUrl = new URL(library.preview!).href;
const pictureOf = (page: Page) =>
  cardOf(page, library).getByRole("img", { name: `${library.name} preview` });
const placeholderOf = (page: Page) => cardOf(page, library).locator("svg.art");

async function scrollToCard(page: Page): Promise<void> {
  await searchField(page).fill(library.name);
  await cardOf(page, library).scrollIntoViewIfNeeded();
}

test("replaces the placeholder with the picture once it is loaded", async ({ page }) => {
  let finish = () => {};
  const loading = new Promise<void>((done) => {
    finish = done;
  });
  await page.route(
    ({ href }) => href === pictureUrl,
    async (route) => {
      await loading;
      await route.fulfill({ body: GIF, contentType: "image/gif" });
    },
  );
  const requested = page.waitForRequest((request) => request.url() === pictureUrl);
  await scrollToCard(page);
  await requested;
  await expect(placeholderOf(page)).toBeVisible();

  finish();
  await expect(pictureOf(page)).toBeVisible();
  await expect(placeholderOf(page)).toHaveCount(0);
});

test("keeps the placeholder when the picture does not load", async ({ page }) => {
  const failed = page.waitForEvent("requestfailed", (request) => request.url() === pictureUrl);
  await scrollToCard(page);
  await failed;
  await expect(placeholderOf(page)).toBeVisible();
  await expect(pictureOf(page)).toHaveCount(0);
});
