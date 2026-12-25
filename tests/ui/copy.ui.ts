import { cards, expect, shownUrls, test } from "./site.ts";

test("copies the link of the library and says so for a moment", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const url = (await shownUrls(page))[1]!;
  const button = cards(page).nth(1).getByRole("button");
  await expect(button).toContainText("Copy SPM URL");
  await button.click();
  await expect(button).toContainText("URL copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url);
  await expect(button).toContainText("Copy SPM URL");
});

test("says when the browser does not let it copy", async ({ page }) => {
  await page.evaluate(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error("denied"));
  });
  const button = cards(page).first().getByRole("button");
  await button.click();
  await expect(button).toContainText("Copy failed");
});
