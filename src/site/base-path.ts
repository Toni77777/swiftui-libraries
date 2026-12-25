/**
 * Path the site is served from: "/repository" on github.io, empty on its own domain.
 * Next.js accepts it only with a leading slash and without a trailing one.
 */
export function normalizeBasePath(value: string | undefined): string {
  const path = (value ?? "").trim().replace(/^\/+|\/+$/g, "");
  return path === "" ? "" : `/${path}`;
}
