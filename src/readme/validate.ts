import { parseGitHubUrl, urlKey } from "../shared/github.ts";
import type { Entry, Issue } from "./types.ts";

// Words that authors add to or drop from a name without changing its meaning.
const NOISE = new Set(["swift", "ui", "ios", "kit", "library", "lib", "package"]);

function words(text: string): string[] {
  return text
    .replace(/swiftui/gi, " swift ui ")
    .replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, "$1 $2")
    .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, "$1 $2")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map((word) => (word.length > 3 ? word.replace(/s$/, "") : word));
}

function meaningful(text: string): string[] {
  return words(text).filter((word) => !NOISE.has(word));
}

const compact = (text: string) => words(text).join("");

/**
 * True when the listed name plausibly belongs to the repository: one contains
 * all the meaningful words of the other. "MijickCamera" matches Mijick/Camera,
 * "CodeScanner" does not match eDeniska/zeplin-preview-swiftui.
 */
export function nameMatchesRepo(name: string, owner: string, repo: string): boolean {
  if (compact(name) === compact(repo)) return true;

  const nameWords = meaningful(name);
  const repoWords = meaningful(repo);
  if (nameWords.length === 0 || repoWords.length === 0) {
    return words(name).some((word) => words(repo).includes(word));
  }

  const joinedName = nameWords.join("");
  const joinedRepo = repoWords.join("");
  const ownerAndRepo = meaningful(owner).join("") + joinedRepo;
  return (
    nameWords.every((word) => ownerAndRepo.includes(word)) ||
    repoWords.every((word) => joinedName.includes(word))
  );
}

/** Checks that need only README.md itself, no network. */
export function validateEntries(entries: Entry[]): Issue[] {
  const issues: Issue[] = [];
  const seen = new Map<string, Entry>();

  for (const entry of entries) {
    const { name, url, category, line } = entry;
    const report = (kind: Issue["kind"], detail: string) =>
      issues.push({ kind, line, category, name, url, detail });

    const github = parseGitHubUrl(url);
    if (github) {
      const { owner, repo, isRoot } = github;
      if (!nameMatchesRepo(name, owner, repo)) {
        report("name-mismatch", `Name does not match repository ${owner}/${repo}`);
      }
      if (!isRoot) {
        report(
          "not-repository-root",
          `Link points inside the repository, expected https://github.com/${owner}/${repo}`,
        );
      }
    }

    const key = urlKey(url);
    const first = seen.get(key);
    if (first) {
      report("duplicate-url", `Same link as ${first.name} on line ${first.line}`);
    } else {
      seen.set(key, entry);
    }
  }

  return issues;
}
