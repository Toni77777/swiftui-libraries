import { expect, test } from "./site.ts";

const ORIGIN = process.env.SITE_ORIGIN || "http://localhost:3000";

test("a shared link has a picture that opens", async ({ page, request, baseURL }) => {
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
    "content",
    "summary_large_image",
  );
  for (const tag of ['meta[property="og:image"]', 'meta[name="twitter:image"]']) {
    const address = new URL((await page.locator(tag).getAttribute("content")) ?? "");
    // Full, with the base path: the apps that show previews do not resolve it themselves.
    expect(address.origin).toBe(new URL(ORIGIN).origin);
    expect(address.pathname).toBe(`${new URL(baseURL!).pathname}opengraph-image.png`);

    const response = await request.get(`${address.pathname}${address.search}`);
    expect(response.ok()).toBe(true);
    expect(response.headers()["content-type"]).toBe("image/png");
    // Width and height stand at fixed places of a PNG.
    const picture = await response.body();
    expect([picture.readUInt32BE(16), picture.readUInt32BE(20)]).toEqual([1200, 630]);
  }
});
