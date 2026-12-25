import type { Page } from "@playwright/test";
import { expect, pagedCategories, test } from "./site.ts";

const THEMES = [
  { theme: "light", background: "rgb(255, 255, 255)" },
  { theme: "dark", background: "rgb(18, 18, 23)" },
] as const;

/** Texts whose contrast with the colour behind them is under the WCAG AA minimum. */
const faintTexts = (page: Page) =>
  page.evaluate(() => {
    const channels = (color: string) => (color.match(/[\d.]+/g) ?? []).map(Number);
    const luminance = (color: string) => {
      const [r = 0, g = 0, b = 0] = channels(color).map((value) => {
        const part = value / 255;
        return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const colorBehind = (element: Element | null): string => {
      if (!element) return "rgb(255, 255, 255)";
      const { backgroundColor } = getComputedStyle(element);
      return channels(backgroundColor)[3] === 0
        ? colorBehind(element.parentElement)
        : backgroundColor;
    };
    const hasText = (element: Element) =>
      [...element.childNodes].some(
        (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
      );
    return [...document.body.querySelectorAll("*:not(script, style, noscript)")]
      .filter(hasText)
      .flatMap((element) => {
        const { color, fontSize } = getComputedStyle(element);
        const [light = 0, dark = 0] = [luminance(color), luminance(colorBehind(element))].sort(
          (a, b) => b - a,
        );
        const contrast = (light + 0.05) / (dark + 0.05);
        const minimum = Number.parseFloat(fontSize) >= 24 ? 3 : 4.5;
        return contrast < minimum ? [`${element.textContent}: ${contrast.toFixed(2)}`] : [];
      });
  });

for (const { theme, background } of THEMES) {
  test.describe(`${theme} theme`, () => {
    test.use({ colorScheme: theme });

    test("follows the system setting", async ({ page }) => {
      await expect(page.locator("html")).toHaveCSS("background-color", background);
      // The colour of the browser's own bars.
      const bars = page.locator(`meta[name="theme-color"][media*="${theme}"]`);
      const color = await bars.evaluate((meta: HTMLMetaElement) => {
        document.body.style.color = meta.content;
        return getComputedStyle(document.body).color;
      });
      expect(color).toBe(background);
    });

    test("has readable texts", async ({ page }) => {
      expect(await faintTexts(page)).toEqual([]);
    });

    test("has readable texts on a category page", async ({ page }) => {
      await page.goto(`./category/${pagedCategories[0]!.slug}/`);
      await expect(page.locator("html")).toHaveCSS("background-color", background);
      expect(await faintTexts(page)).toEqual([]);
    });
  });
}

test("changes together with the system setting", async ({ page }) => {
  for (const { theme, background } of THEMES.toReversed()) {
    await page.emulateMedia({ colorScheme: theme });
    await expect(page.locator("html")).toHaveCSS("background-color", background);
  }
});
