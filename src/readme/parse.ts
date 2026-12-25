import type { Catalog, Category, Library } from "../catalog/types.ts";
import type { Entry, Issue } from "./types.ts";

export interface ParseResult {
  catalog: Catalog;
  entries: Entry[];
  issues: Issue[];
}

const HEADING = /^##\s+(.+?)\s*#*\s*$/;
const TOC_ITEM = /^\s*[-*+]\s+\[([^\]]+)\]\(#([^)]*)\)\s*$/;
const LIST_ITEM = /^\s*[-*+]\s+(.*)$/;
// The URL may contain one level of brackets: https://example.com/a_(b)
const LIBRARY = /^\[(.+?)\]\(\s*(https?:\/\/(?:[^\s()]|\([^\s()]*\))+)\s*\)(.*)$/;
const DESCRIPTION_SEPARATOR = /^\s*[-–—:]\s*/;

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Headings are written as anchors ("Bezier-Path"); the table of contents holds the
 * readable names ("Bezier Path"). Returns them by slug.
 */
function readTitles(lines: string[]): Map<string, string> {
  const titles = new Map<string, string>();
  for (const line of lines) {
    const [, title, anchor] = TOC_ITEM.exec(line) ?? [];
    if (title !== undefined && anchor !== undefined) titles.set(slugify(anchor), title.trim());
  }
  return titles;
}

/** Reads `[Name](url) - Description`, returns null for anything else. */
function readLibrary(text: string): Library | null {
  const [, name, url, rest = ""] = LIBRARY.exec(text) ?? [];
  if (name === undefined || url === undefined) return null;
  return {
    name: name.trim(),
    url,
    description: rest.replace(DESCRIPTION_SEPARATOR, "").trim(),
  };
}

/**
 * Reads the list as contributors write it: `## Category`, then one
 * `- [Name](url) - Description` line per library. Lines that look like an entry
 * but can't be read are reported, never dropped silently.
 */
export function parseReadme(markdown: string): ParseResult {
  const lines = markdown.replace(/^\uFEFF/, "").split(/\r?\n/);
  const titles = readTitles(lines);
  const categories = new Map<string, Category>();
  const entries: Entry[] = [];
  const issues: Issue[] = [];
  let current: Category | undefined;

  for (const [index, line] of lines.entries()) {
    const heading = HEADING.exec(line)?.[1];
    if (heading !== undefined) {
      const slug = slugify(heading);
      // A category may appear twice, its libraries are then put together.
      current = categories.get(slug) ?? { name: titles.get(slug) ?? heading, slug, libraries: [] };
      categories.set(slug, current);
      continue;
    }

    const item = LIST_ITEM.exec(line)?.[1];
    if (item === undefined || !current || TOC_ITEM.test(line)) continue;

    const position = { line: index + 1, category: current.name };
    const library = readLibrary(item.trim());
    if (!library) {
      issues.push({ kind: "unparsed-line", ...position, name: "", url: "", detail: line.trim() });
      continue;
    }

    current.libraries.push(library);
    entries.push({ ...library, ...position });
    if (!library.description) {
      const { name, url } = library;
      const detail = "No description after the link";
      issues.push({ kind: "missing-description", ...position, name, url, detail });
    }
  }

  return {
    // Headings without libraries are prose, e.g. the call for contributions.
    catalog: {
      categories: [...categories.values()].filter(({ libraries }) => libraries.length > 0),
    },
    entries,
    issues,
  };
}
