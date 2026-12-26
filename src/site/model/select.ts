import type { Activity } from "./activity.ts";
import type { Card } from "./cards.ts";
import { compareVersions, iosVersion } from "./format.ts";

export type Sort = "stars" | "updated" | "name";

export interface Filters {
  query: string;
  /** Category slug, null for all categories. */
  category: string | null;
  activity: Activity | null;
  /** Name of a platform the library must list. */
  platform: string | null;
  /** The library must run on this version of iOS, so its own minimum is the same or lower. */
  ios: string | null;
  sort: Sort;
}

export const NO_FILTERS: Filters = {
  query: "",
  category: null,
  activity: null,
  platform: null,
  ios: null,
  sort: "stars",
};

/** False when all cards are shown, in any order. */
export function isFiltered({ query, category, activity, platform, ios }: Filters): boolean {
  return query.trim() !== "" || [category, activity, platform, ios].some((value) => value !== null);
}

/** What the libraries can be filtered by. Only values that at least one of them has. */
export interface FilterOptions {
  /** Most common first. */
  platforms: string[];
  /** Oldest first. */
  iosVersions: string[];
}

export function toFilterOptions(cards: Card[]): FilterOptions {
  const counts = new Map<string, number>();
  const versions = new Set<string>();
  for (const { platforms } of cards) {
    for (const { name } of platforms) counts.set(name, (counts.get(name) ?? 0) + 1);
    const version = iosVersion(platforms);
    if (version !== null) versions.add(version);
  }
  return {
    platforms: [...counts].sort(([, a], [, b]) => b - a).map(([name]) => name),
    iosVersions: [...versions].sort(compareVersions),
  };
}

const byName = (a: Card, b: Card) => a.name.localeCompare(b.name, "en", { sensitivity: "base" });

/** Libraries GitHub has not answered for yet go last. */
const COMPARE: Record<Sort, (a: Card, b: Card) => number> = {
  stars: (a, b) => (b.stars ?? -1) - (a.stars ?? -1) || byName(a, b),
  updated: (a, b) => time(b) - time(a) || byName(a, b),
  name: byName,
};

function time(card: Card): number {
  return card.lastCommitAt === null ? 0 : Date.parse(card.lastCommitAt);
}

function runsOn(card: Card, ios: string): boolean {
  const minimum = iosVersion(card.platforms);
  return minimum !== null && compareVersions(minimum, ios) <= 0;
}

/**
 * Every word of the query must appear in the name, category or description. A library whose
 * state or platforms are not known does not pass a filter by them.
 */
export function selectCards(cards: Card[], filters: Filters): Card[] {
  const { query, category, activity, platform, ios, sort } = filters;
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return cards
    .filter((card) => {
      if (category !== null && card.categorySlug !== category) return false;
      if (activity !== null && card.activity !== activity) return false;
      if (platform !== null && !card.platforms.some(({ name }) => name === platform)) return false;
      if (ios !== null && !runsOn(card, ios)) return false;
      const text = `${card.name}\n${card.category}\n${card.description}`.toLowerCase();
      return words.every((word) => text.includes(word));
    })
    .sort(COMPARE[sort]);
}
