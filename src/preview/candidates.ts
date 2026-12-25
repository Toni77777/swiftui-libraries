import { type GitHubRepo, rawUrl } from "../shared/github.ts";

export interface Candidate {
  /** Absolute https address. */
  url: string;
  alt: string;
}

/** Badges, donate buttons and counters, and Apple's own icons. Subdomains count too. */
const NOT_A_DEMO_HOSTS = [
  // Badges
  "shields.io",
  "badgen.net",
  "badge.fury.io",
  "codecov.io",
  "coveralls.io",
  "travis-ci.org",
  "travis-ci.com",
  "bitrise.io",
  "circleci.com",
  "codebeat.co",
  "codacy.com",
  "herokuapp.com",
  "vercel.app",
  "deepwiki.com",
  "glama.ai",
  // Donations
  "buymeacoffee.com",
  "ko-fi.com",
  "patreon.com",
  "paypal.com",
  "paypalobjects.com",
  "opencollective.com",
  // Counters
  "star-history.com",
  "contrib.rocks",
  // Icons
  "developer.apple.com",
];

const isOnHost = (hostname: string, host: string) =>
  hostname === host || hostname.endsWith(`.${host}`);

/** Words that mark a picture as something other than a demo, as `words` spells them. */
const NOT_A_DEMO =
  /(^|-)(logo|logotype|icon|badge|banner|hero|sponsors?|donate|paypal|buy-me-a-coffee|avatar|license|build-status)(-|$)/;

/** Lower-case words joined by dashes: "AppIcon@2x.png" -> "app-icon-2x-png". */
const words = (text: string) =>
  text
    .replace(/([a-z])([A-Z])/g, "$1-$2")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .toLowerCase();

function stripNonContent(markdown: string): string {
  return markdown
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/^ {0,3}(`{3,}|~{3,})[\s\S]*?^ {0,3}\1[`~]*[ \t]*$/gm, "")
    .replace(/(`+)(?!`)[^\n]*?[^`\n]\1(?!`)/g, "");
}

/** Turns an address from a README into the one a browser can load the picture from. */
export function resolveImageUrl(source: string, repo: GitHubRepo): string | null {
  const src = source.trim().replaceAll("&amp;", "&");
  const base = src.startsWith("//") ? "https://github.com/" : rawUrl(repo);
  const relative = /^\/[^/]/.test(src) ? src.slice(1) : src;
  if (!URL.canParse(relative, base)) return null;

  const url = new URL(relative, base);
  // "#gh-light-mode-only" is a hint for GitHub, not a part of the address.
  url.hash = "";
  // A page served over https can't show pictures loaded over http.
  if (url.protocol === "http:") url.protocol = "https:";
  if (url.protocol !== "https:") return null;

  const file = /^\/([^/]+)\/([^/]+)\/(?:blob|raw)\/(.+)$/.exec(url.pathname);
  if (/^(www\.)?github\.com$/.test(url.hostname) && file) {
    return `https://raw.githubusercontent.com/${file[1]}/${file[2]}/${file[3]}`;
  }
  return url.href;
}

function looksLikeDemo({ url, alt }: Candidate): boolean {
  const { hostname, pathname } = new URL(url);
  if (NOT_A_DEMO_HOSTS.some((host) => isOnHost(hostname, host))) return false;
  // Vector pictures in a README are badges and logos.
  if (/\.svg$/i.test(pathname)) return false;
  let file = pathname.split("/").at(-1) ?? "";
  try {
    file = decodeURIComponent(file);
  } catch {
    // A stray "%" in the name, the raw text is good enough.
  }
  return !NOT_A_DEMO.test(words(file)) && !NOT_A_DEMO.test(words(alt));
}

const attribute = (tag: string, name: string) => {
  const match = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(tag);
  return match?.[1] ?? match?.[2] ?? match?.[3] ?? "";
};

/** Pictures of a README that may show the component, in reading order. */
export function findCandidates(markdown: string, repo: GitHubRepo): Candidate[] {
  const text = stripNonContent(markdown);
  const references = new Map<string, string>();
  for (const [, label = "", url = ""] of text.matchAll(/^ {0,3}\[([^\]]+)\]:\s*<?([^\s>]+)/gm)) {
    references.set(label.toLowerCase(), url);
  }

  // An <img> tag, ![alt](address "title") or ![alt][reference].
  const pictures =
    /<img\s[^>]*>|!\[([^\]]*)\](?:\(\s*(?:<([^>\n]+)>|((?:[^\s()]|\([^\s()]*\))+))[^)]*\)|\[([^\]]*)\])/gi;
  const found = new Map<string, Candidate>();
  for (const [tag, markdownAlt = "", bracketed, plain, reference] of text.matchAll(pictures)) {
    const isTag = /^<img/i.test(tag);
    const alt = isTag ? attribute(tag, "alt") : markdownAlt;
    const source = isTag
      ? attribute(tag, "src")
      : (bracketed ?? plain ?? references.get((reference || markdownAlt).toLowerCase()));
    const url = source ? resolveImageUrl(source, repo) : null;
    if (url && !found.has(url) && looksLikeDemo({ url, alt })) found.set(url, { url, alt });
  }
  return [...found.values()];
}
