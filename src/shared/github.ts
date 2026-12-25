export interface GitHubRepo {
  owner: string;
  repo: string;
  /** False when the link points inside the repository, e.g. to a file. */
  isRoot: boolean;
}

/** Returns null when the link is not a GitHub repository. */
export function parseGitHubUrl(url: string): GitHubRepo | null {
  if (!URL.canParse(url)) return null;
  const { hostname, pathname } = new URL(url);
  if (hostname !== "github.com" && hostname !== "www.github.com") return null;
  const [owner, repo, ...rest] = pathname.split("/").filter(Boolean);
  if (!owner || !repo) return null;
  return { owner, repo: repo.replace(/\.git$/, ""), isRoot: rest.length === 0 };
}

/** Same key for links that lead to the same place. GitHub ignores case. */
export function urlKey(url: string): string {
  const github = parseGitHubUrl(url);
  if (github) return `github.com/${github.owner}/${github.repo}`.toLowerCase();
  return url.replace(/\/+$/, "");
}

/** Address of a file in the default branch, or of its root folder without a path. */
export function rawUrl({ owner, repo }: Omit<GitHubRepo, "isRoot">, path = ""): string {
  return `https://raw.githubusercontent.com/${owner}/${repo}/HEAD/${path}`;
}

/** A link to a repository, with the key its data is stored under. */
export interface RepoLink {
  /** Made by `urlKey`. */
  key: string;
  url: string;
  repo: GitHubRepo;
}

/** The GitHub repositories among the links, each one once. */
export function listRepos(urls: string[]): RepoLink[] {
  const repos = new Map<string, RepoLink>();
  for (const url of urls) {
    const repo = parseGitHubUrl(url);
    const key = urlKey(url);
    if (repo) repos.set(key, { key, url, repo });
  }
  return [...repos.values()];
}
