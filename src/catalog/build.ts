import { urlKey } from "../shared/github.ts";
import type { Catalog, Platform, RepoStats, SiteData, SiteLibrary } from "./types.ts";

export interface FreshData {
  /** All maps are keyed by `urlKey`. */
  stats: Map<string, RepoStats>;
  /** Null means the repository has no Package.swift. */
  platforms: Map<string, Platform[] | null>;
  /** Null means the README has no suitable picture. */
  previews: Map<string, string | null>;
  /** Previews chosen by hand, they win over the found ones. Null shows none. */
  overrides: Map<string, string | null>;
}

/** Libraries of an earlier data.json by `urlKey`. */
export function indexLibraries(data: SiteData | null): Map<string, SiteLibrary> {
  const libraries = data?.categories.flatMap((category) => category.libraries) ?? [];
  return new Map(libraries.map((library) => [urlKey(library.url), library]));
}

/** Null is an answer too, "there is none". Undefined means that nothing is known. */
function firstAnswer<T>(...answers: (T | null | undefined)[]): T | null {
  return answers.find((answer) => answer !== undefined) ?? null;
}

/**
 * Joins the catalog with fresh data. What could not be loaded this time keeps
 * the value from the previous data.json, so a failure never removes it.
 */
export function buildSiteData(
  catalog: Catalog,
  { stats, platforms, previews, overrides }: FreshData,
  previous: SiteData | null,
  now: Date,
): SiteData {
  const known = indexLibraries(previous);
  return {
    updatedAt: now.toISOString(),
    categories: catalog.categories.map((category) => ({
      ...category,
      libraries: category.libraries.map((library) => {
        const key = urlKey(library.url);
        const before = known.get(key);
        return {
          ...library,
          github: firstAnswer(stats.get(key), before?.github),
          platforms: firstAnswer(platforms.get(key), before?.platforms),
          preview: firstAnswer(overrides.get(key), previews.get(key), before?.preview),
        };
      }),
    })),
  };
}
