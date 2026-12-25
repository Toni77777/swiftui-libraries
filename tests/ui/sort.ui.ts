import type { Page } from "@playwright/test";
import { expect, expectCount, libraries, shownUrls, test } from "./site.ts";

const byUrl = new Map(libraries.map((library) => [library.url, library]));
const descending = (values: number[]) => values.toSorted((a, b) => b - a);

/** Libraries of the cards, in the order of the page. */
const shown = async (page: Page) => (await shownUrls(page)).map((url) => byUrl.get(url)!);

const sortBy = (page: Page, name: string) =>
  page.getByRole("group", { name: "Sort by" }).getByRole("button", { name });

test.beforeEach(async ({ page }) => {
  await page.getByRole("button", { name: /^Show \d+ more$/ }).click();
  await expectCount(page, libraries.length);
});

test("starts with the most stars", async ({ page }) => {
  await expect(sortBy(page, "Stars")).toHaveAttribute("aria-pressed", "true");
  const stars = (await shown(page)).map(({ github }) => github?.stars ?? -1);
  expect(stars).toEqual(descending(stars));
});

test("sorts by the last commit", async ({ page }) => {
  await sortBy(page, "Recently updated").click();
  await expect(sortBy(page, "Recently updated")).toHaveAttribute("aria-pressed", "true");
  await expect(sortBy(page, "Stars")).toHaveAttribute("aria-pressed", "false");
  const times = (await shown(page)).map(({ github }) => Date.parse(github?.lastCommitAt ?? "1970"));
  expect(times).toEqual(descending(times));
});

test("sorts by name, ignoring case", async ({ page }) => {
  await sortBy(page, "Name").click();
  await expect(sortBy(page, "Name")).toHaveAttribute("aria-pressed", "true");
  const names = (await shown(page)).map(({ name }) => name);
  const { compare } = new Intl.Collator("en", { sensitivity: "base" });
  expect(names).toEqual(names.toSorted(compare));
});
