import type { Card } from "./cards.ts";

export type Sort = "stars" | "updated" | "name";

export interface Filters {
  query: string;
  /** Category slug, null for all categories. */
  category: string | null;
  sort: Sort;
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

/** Every word of the query must appear in the name, category or description. */
export function selectCards(cards: Card[], { query, category, sort }: Filters): Card[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return cards
    .filter((card) => {
      if (category !== null && card.categorySlug !== category) return false;
      const text = `${card.name}\n${card.category}\n${card.description}`.toLowerCase();
      return words.every((word) => text.includes(word));
    })
    .sort(COMPARE[sort]);
}
