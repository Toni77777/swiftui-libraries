import type { Page } from "@playwright/test";
import data from "../../data/data.json" with { type: "json" };
import type { SiteLibrary } from "../../src/catalog/types.ts";
import { ACTIVITIES, activityOf } from "../../src/site/model/activity.ts";
import { categories, chipOf, expect, expectCount, libraries, searchField, shownUrls, test } from "./site.ts";

const stateChip = (page: Page, state: string) =>
  page.getByRole("group", { name: "State" }).getByRole("button", { name: state, exact: true });
const platformList = (page: Page) => page.getByRole("combobox", { name: "Platform" });
const iosList = (page: Page) => page.getByRole("combobox", { name: "Minimum iOS" });

const hasState = (state: string) => ({ github }: SiteLibrary) =>
  activityOf(github?.lastCommitAt ?? null, data.updatedAt) === state;
const lists = (platform: string) => ({ platforms }: SiteLibrary) =>
  platforms?.some(({ name }) => name === platform) ?? false;
const runsOnIos = (version: number) => ({ platforms }: SiteLibrary) =>
  platforms?.some(
    ({ name, minVersion }) =>
      name === "iOS" && minVersion !== null && Number.parseFloat(minVersion) <= version,
  ) ?? false;

async function expectLibraries(page: Page, expected: SiteLibrary[]): Promise<void> {
  await expectCount(page, expected.length);
  expect((await shownUrls(page)).toSorted()).toEqual(expected.map(({ url }) => url).toSorted());
}

for (const state of ACTIVITIES) {
  test(`one click leaves only ${state}, a second one shows all again`, async ({ page }) => {
    const before = await shownUrls(page);
    const chip = stateChip(page, state);
    await chip.click();
    await expect(chip).toHaveAttribute("aria-pressed", "true");
    await expectLibraries(page, libraries.filter(hasState(state)));

    await chip.click();
    await expect(chip).toHaveAttribute("aria-pressed", "false");
    expect(await shownUrls(page)).toEqual(before);
  });
}

test("filters by platform", async ({ page }) => {
  await platformList(page).selectOption("macOS");
  await expectLibraries(page, libraries.filter(lists("macOS")));
});

test("shows the libraries that run on the chosen iOS", async ({ page }) => {
  const options = await iosList(page).getByRole("option").allTextContents();
  // From the middle of the list, so that it leaves some libraries out.
  const option = options[Math.floor(options.length / 2)]!;
  await iosList(page).selectOption(option);
  const version = Number.parseFloat(option.replace("iOS ", ""));
  await expectLibraries(page, libraries.filter(runsOnIos(version)));
});

test("combines all filters with the category", async ({ page }) => {
  const category = categories[0]!;
  await chipOf(page, category).click();
  await stateChip(page, "Unmaintained").click();
  await platformList(page).selectOption("iOS");
  await iosList(page).selectOption({ index: 1 });
  const oldest = Number.parseFloat(await iosList(page).inputValue());
  await expectLibraries(
    page,
    category.libraries.filter(
      (library) => hasState("Unmaintained")(library) && runsOnIos(oldest)(library),
    ),
  );
});

test("clears every filter at once and keeps the sort", async ({ page }) => {
  const byName = page.getByRole("button", { name: "Name", exact: true });
  await byName.click();
  await stateChip(page, "Active").click();
  await platformList(page).selectOption("macOS");
  await iosList(page).selectOption({ index: 1 });
  await searchField(page).fill("no library has these words");
  await page.getByRole("button", { name: "Clear filters" }).click();

  await expect(stateChip(page, "Active")).toHaveAttribute("aria-pressed", "false");
  await expect(platformList(page)).toHaveValue("");
  await expect(iosList(page)).toHaveValue("");
  await expect(byName).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: /^Show \d+ more$/ })).toBeVisible();
});
