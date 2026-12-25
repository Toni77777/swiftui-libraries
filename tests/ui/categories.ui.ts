import { categories, categoryFilter, chipOf, expect, expectCount, shownUrls, test } from "./site.ts";

test("shows only the chosen category, a second click shows all again", async ({ page }) => {
  const before = await shownUrls(page);
  const category = categories[0]!;
  const chip = chipOf(page, category);
  await chip.click();
  await expect(chip).toHaveAttribute("aria-pressed", "true");
  await expectCount(page, category.libraries.length);
  expect((await shownUrls(page)).toSorted()).toEqual(
    category.libraries.map(({ url }) => url).toSorted(),
  );

  await chip.click();
  await expect(chip).toHaveAttribute("aria-pressed", "false");
  expect(await shownUrls(page)).toEqual(before);
});

test("keeps a category from the full list visible after the list is closed", async ({ page }) => {
  const filter = categoryFilter(page);
  const last = categories.at(-1)!;
  const chip = chipOf(page, last);
  await expect(chip).toHaveCount(0);

  await filter.getByRole("button", { name: /^\+\d+ more$/ }).click();
  // The chips of the categories, "All" and "Show less".
  await expect(filter.getByRole("button")).toHaveCount(categories.length + 2);
  await chip.click();
  await filter.getByRole("button", { name: "Show less" }).click();
  await expect(chip).toHaveAttribute("aria-pressed", "true");
  await expectCount(page, last.libraries.length);
});
