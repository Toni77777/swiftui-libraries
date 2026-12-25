import { existsSync } from "node:fs";
import type { Locator } from "@playwright/test";
import { expect, pagedCategories, searchField, test } from "./site.ts";

const NAME = "Suggest a library";

/** GitHub opens an empty issue when the address names a form that does not exist. */
async function expectForm(link: Locator): Promise<void> {
  await expect(link).toBeVisible();
  const url = new URL((await link.getAttribute("href"))!);
  expect(url.origin + url.pathname).toBe(
    "https://github.com/Toni77777/swiftui-libraries/issues/new",
  );
  const form = url.searchParams.get("template")!;
  expect(existsSync(new URL(`../../.github/ISSUE_TEMPLATE/${form}`, import.meta.url))).toBe(true);
}

test("every page leads to the form in the header and the footer", async ({ page }) => {
  for (const path of ["./", `./category/${pagedCategories[0]!.slug}/`]) {
    await page.goto(path);
    for (const part of ["banner", "contentinfo"] as const) {
      await expectForm(page.getByRole(part).getByRole("link", { name: NAME }));
    }
  }
});

test("offers the form when nothing is found", async ({ page }) => {
  await searchField(page).fill("no library has these words");
  await expectForm(page.getByRole("main").getByRole("link", { name: NAME }));
});

test("on a phone the footer has the button and the header stays small", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("banner").getByRole("link", { name: NAME })).toBeHidden();
  await expectForm(page.getByRole("contentinfo").getByRole("link", { name: NAME }));
});
