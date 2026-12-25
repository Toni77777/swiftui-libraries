import {
  cardOf,
  cards,
  categories,
  categoryFilter,
  chipOf,
  expect,
  expectCount,
  findLibrary,
  libraries,
  searchField,
  shownUrls,
  test,
} from "./site.ts";

const NOTHING = "no library has these words";

test("finds libraries by name, category and description", async ({ page }) => {
  const word = categories[0]!.name.split(" ")[0]!.toLowerCase();
  const expected = categories.flatMap((category) =>
    category.libraries.filter(({ name, description }) =>
      [name, category.name, description].some((text) => text.toLowerCase().includes(word)),
    ),
  );
  await searchField(page).fill(word.toUpperCase());
  await expectCount(page, expected.length);
  expect((await shownUrls(page)).toSorted()).toEqual(expected.map(({ url }) => url).toSorted());
});

test("searches inside the chosen category", async ({ page }) => {
  const inside = findLibrary();
  const own = categories.find((category) => category.libraries.includes(inside))!;
  const other = categories.slice(0, 2).find((category) => category !== own)!;
  await categoryFilter(page).getByRole("button", { name: /^\+\d+ more$/ }).click();
  await chipOf(page, own).click();
  await searchField(page).fill(inside.name);
  await expect(cardOf(page, inside)).toBeVisible();

  await chipOf(page, other).click();
  await expect(cardOf(page, inside)).toHaveCount(0);
});

test("says when nothing is found and clears the filters", async ({ page }) => {
  const all = categoryFilter(page).getByRole("button", { name: "All", exact: true });
  const [before] = await shownUrls(page);
  await chipOf(page, categories[0]!).click();
  await searchField(page).fill(NOTHING);
  await expect(page.getByRole("heading", { name: "Nothing matches these filters" })).toBeVisible();
  await expectCount(page, 0);

  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(searchField(page)).toHaveValue("");
  await expect(searchField(page)).toBeFocused();
  await expect(all).toHaveAttribute("aria-pressed", "true");
  expect((await shownUrls(page))[0]).toBe(before);
});

test("puts the focus in the field on Ctrl+K and Cmd+K", async ({ page }) => {
  for (const shortcut of ["Control+k", "Meta+k"]) {
    await searchField(page).blur();
    await page.keyboard.press(shortcut);
    await expect(searchField(page)).toBeFocused();
  }
});

test("shows the results on a phone after Enter", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await searchField(page).fill(libraries[0]!.name);
  await expect(cards(page).first()).not.toBeInViewport();
  await searchField(page).press("Enter");
  await expect(cards(page).first()).toBeInViewport();
});
