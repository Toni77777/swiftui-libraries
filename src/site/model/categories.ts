import type { SiteData } from "../../catalog/types.ts";
import { type Card, toCards } from "./cards.ts";
import { selectCards } from "./select.ts";

export interface CategoryChip {
  name: string;
  slug: string;
  count: number;
}

/** With fewer libraries there is little to compare, and the page would add nothing to the home page. */
const MIN_LIBRARIES = 4;

/** Largest categories first, equal ones in README.md order. */
export function toChips(data: SiteData): CategoryChip[] {
  return data.categories
    .map(({ name, slug, libraries }) => ({ name, slug, count: libraries.length }))
    .sort((a, b) => b.count - a.count);
}

/** Categories that have a page of their own, largest first. */
export function pagedChips(data: SiteData): CategoryChip[] {
  return toChips(data).filter(({ count }) => count >= MIN_LIBRARIES);
}

/** Path of the page inside the site, without the base path. */
export const categoryPath = (slug: string) => `/category/${slug}/`;

/** Cards of one category, most stars first. */
export function categoryCards(data: SiteData, slug: string): Card[] {
  return selectCards(toCards(data), { query: "", category: slug, sort: "stars" });
}

/** "A has the most stars, B has the latest commit." Empty while GitHub has not answered. */
export function highlights(cards: Card[]): string {
  const [popular] = selectCards(cards, { query: "", category: null, sort: "stars" });
  const [fresh] = selectCards(cards, { query: "", category: null, sort: "updated" });
  const stars = popular && popular.stars !== null ? popular : null;
  const commit = fresh && fresh.lastCommitAt !== null ? fresh : null;
  if (stars && stars === commit) return `${stars.name} has the most stars and the latest commit.`;
  const parts = [
    stars && `${stars.name} has the most stars`,
    commit && `${commit.name} has the latest commit`,
  ].filter(Boolean);
  return parts.length > 0 ? `${parts.join(", ")}.` : "";
}
