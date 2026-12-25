import type { Platform, SiteData } from "../../catalog/types.ts";

/** What a library card shows. */
export interface Card {
  /** Unique in the catalog: the same link may stand in two categories. */
  id: string;
  name: string;
  url: string;
  description: string;
  category: string;
  categorySlug: string;
  stars: number | null;
  lastCommitAt: string | null;
  /** Platforms the library lists in Package.swift, empty when that is unknown. */
  platforms: Platform[];
  /** Address of a picture or GIF of the component, null for a placeholder. */
  preview: string | null;
}

export interface CategoryChip {
  name: string;
  slug: string;
  count: number;
}

export function toCards(data: SiteData): Card[] {
  return data.categories.flatMap((category) =>
    category.libraries.map(({ name, url, description, github, platforms, preview }) => ({
      id: `${category.slug} ${name} ${url}`,
      name,
      url,
      description,
      category: category.name,
      categorySlug: category.slug,
      stars: github?.stars ?? null,
      lastCommitAt: github?.lastCommitAt ?? null,
      platforms: platforms ?? [],
      preview,
    })),
  );
}

/** Largest categories first, equal ones in README.md order. */
export function toChips(data: SiteData): CategoryChip[] {
  return data.categories
    .map(({ name, slug, libraries }) => ({ name, slug, count: libraries.length }))
    .sort((a, b) => b.count - a.count);
}
