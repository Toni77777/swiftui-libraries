import data from "../../data/data.json" with { type: "json" };
import { ACTIVITY_HINT, activityOf } from "../../src/site/model/activity.ts";
import { cardOf, expect, findLibrary, libraries, pagedCategories, test } from "./site.ts";

const stateOf = (lastCommitAt: string | null | undefined) =>
  activityOf(lastCommitAt ?? null, data.updatedAt);

for (const state of ["Active", "Quiet", "Unmaintained"] as const) {
  test(`marks a library as ${state}`, async ({ page }) => {
    test.skip(!libraries.some(({ github }) => stateOf(github?.lastCommitAt) === state));
    const library = findLibrary(({ github }) => stateOf(github?.lastCommitAt) === state);
    await page.getByRole("button", { name: /^Show \d+ more$/ }).click();
    const label = cardOf(page, library).getByText(state, { exact: true });
    await expect(label).toBeVisible();
    await expect(label).toHaveAttribute("title", ACTIVITY_HINT[state]);
  });
}

test("marks the libraries on a category page too", async ({ page }) => {
  const category = pagedCategories[0]!;
  await page.goto(`./category/${category.slug}/`);
  const known = category.libraries.filter(({ github }) => github?.lastCommitAt);
  await expect(page.getByRole("article").locator(".state")).toHaveCount(known.length);
});
