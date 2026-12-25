import { parseGitHubUrl, urlKey } from "../shared/github.ts";

/** Keyed by `urlKey`: the picture to show instead of the found one, null to show none. */
export type PreviewOverrides = Map<string, string | null>;

/** Checks data/preview-overrides.json, so that a typo does not go unnoticed. */
export function parseOverrides(json: unknown): PreviewOverrides {
  if (typeof json !== "object" || json === null || Array.isArray(json)) {
    throw new Error("preview-overrides.json must be an object");
  }
  const overrides: PreviewOverrides = new Map();
  for (const [library, picture] of Object.entries(json)) {
    if (!parseGitHubUrl(library)?.isRoot) {
      throw new Error(`preview-overrides.json: "${library}" is not a link to a GitHub repository`);
    }
    if (picture !== null && !(typeof picture === "string" && /^https:\/\/./.test(picture))) {
      throw new Error(`preview-overrides.json: ${library} needs an https address or null`);
    }
    overrides.set(urlKey(library), picture);
  }
  return overrides;
}
