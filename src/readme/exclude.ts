import type { Catalog } from "../catalog/types.ts";
import type { Issue, IssueKind } from "./types.ts";

/**
 * Entries with these problems are left out of the catalog until README.md is
 * fixed. `unchecked-link` is not here on purpose: a network failure or a rate
 * limit says nothing about the library itself.
 */
const EXCLUDING_KINDS: ReadonlySet<IssueKind> = new Set<IssueKind>([
  "name-mismatch",
  "not-repository-root",
  "broken-link",
]);

const key = (category: string, name: string, url: string) => JSON.stringify([category, name, url]);

/** Returns the catalog without excluded entries and without categories left empty. */
export function excludeProblemEntries(catalog: Catalog, issues: Issue[]): Catalog {
  const excluded = new Set(
    issues
      .filter((issue) => EXCLUDING_KINDS.has(issue.kind))
      .map((issue) => key(issue.category, issue.name, issue.url)),
  );
  return {
    categories: catalog.categories
      .map((category) => ({
        ...category,
        libraries: category.libraries.filter(
          ({ name, url }) => !excluded.has(key(category.name, name, url)),
        ),
      }))
      .filter((category) => category.libraries.length > 0),
  };
}

export function countLibraries(catalog: Catalog): number {
  return catalog.categories.reduce((total, category) => total + category.libraries.length, 0);
}
