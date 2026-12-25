/**
 * Path the site is served from: "/repository" on github.io, empty on its own domain.
 * Next.js accepts it only with a leading slash and without a trailing one.
 */
export function normalizeBasePath(value: string | undefined): string {
  const path = (value ?? "").trim().replace(/^\/+|\/+$/g, "");
  return path === "" ? "" : `/${path}`;
}

/** Full address of the home page, which search engines need: "https://owner.github.io/repository/". */
export function siteAddress(origin: string | undefined, basePath: string | undefined): string {
  return new URL(`${normalizeBasePath(basePath)}/`, origin?.trim() || "http://localhost:3000").href;
}
