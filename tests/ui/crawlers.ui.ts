import type { Page } from "@playwright/test";
import { siteAddress } from "../../src/site/base-path.ts";
import { categoryPath } from "../../src/site/model/categories.ts";
import { expect, libraries, pagedCategories, test } from "./site.ts";

const address = siteAddress(process.env.SITE_ORIGIN, process.env.SITE_BASE_PATH);

/** The page as it is sent, before its scripts run. */
const fromHtml = (page: Page) =>
  page.evaluate(async () => {
    const html = await (await fetch("./")).text();
    const parsed = new DOMParser().parseFromString(html, "text/html");
    return {
      sent: [...parsed.querySelectorAll("article")].map((card) => ({
        name: card.querySelector("h3 a")?.textContent,
        url: card.querySelector("h3 a")?.getAttribute("href"),
        description: card.querySelector(".desc")?.textContent,
      })),
      canonical: parsed.querySelector('link[rel="canonical"]')?.getAttribute("href"),
      robots: parsed.querySelector('meta[name="robots"]')?.getAttribute("content"),
    };
  });

test("the HTML has every library without scripts", async ({ page }) => {
  const { sent } = await fromHtml(page);
  expect(sent).toHaveLength(libraries.length);
  expect(sent).toEqual(
    expect.arrayContaining(
      libraries.map(({ name, url, description }) => ({ name, url, description })),
    ),
  );
});

test("the page may be indexed and names its address", async ({ page }) => {
  const { canonical, robots } = await fromHtml(page);
  expect(canonical).toBe(address);
  expect(robots).toBeUndefined();
});

test("the sitemap has the addresses of the home page and of every category page", async ({ page, request }) => {
  const response = await request.get("./sitemap.xml");
  expect(response.ok()).toBe(true);
  const addresses = await page.evaluate(
    (xml) =>
      [...new DOMParser().parseFromString(xml, "text/xml").querySelectorAll("url > loc")].map(
        (loc) => loc.textContent,
      ),
    await response.text(),
  );
  const { SITE_ORIGIN, SITE_BASE_PATH } = process.env;
  const categoryAddresses = pagedCategories.map(({ slug }) =>
    siteAddress(SITE_ORIGIN, SITE_BASE_PATH, categoryPath(slug)),
  );
  expect(addresses).toEqual([address, ...categoryAddresses]);
});
