import type { Platform, SiteData } from "../../catalog/types.ts";
import { type Activity, activityOf } from "./activity.ts";

/** What a library card and a row of the comparison show. */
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
  /** Null when the last commit is not known. */
  activity: Activity | null;
  /** Platforms the library lists in Package.swift, empty when that is unknown. */
  platforms: Platform[];
  /** SPDX id, "Other" when GitHub can't name it, null when none is known. */
  license: string | null;
  /** Address of a picture or GIF of the component, null for a placeholder. */
  preview: string | null;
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
      activity: activityOf(github?.lastCommitAt ?? null, data.updatedAt),
      platforms: platforms ?? [],
      license: github?.license ?? null,
      preview,
    })),
  );
}
