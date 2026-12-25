export interface Library {
  name: string;
  url: string;
  description: string;
}

export interface Category {
  name: string;
  /** Used in site addresses such as `/category/chart/`. */
  slug: string;
  libraries: Library[];
}

/** The shape of data/libraries.json: the list without data from GitHub. */
export interface Catalog {
  categories: Category[];
}

export interface RepoStats {
  stars: number;
  /** ISO date of the last commit in the default branch, null for an empty repository. */
  lastCommitAt: string | null;
  /** SPDX id such as "MIT", "Other" for a license GitHub can't name, null when there is none. */
  license: string | null;
}

/** For example `{ "name": "iOS", "minVersion": "15" }`. */
export interface Platform {
  name: string;
  minVersion: string | null;
}

export interface SiteLibrary extends Library {
  /** Null until GitHub has answered for this repository at least once. */
  github: RepoStats | null;
  /**
   * Minimum versions from the library's Package.swift. A platform that is not listed may
   * still work. Empty when the file lists none, null when there is no file or no answer yet.
   */
  platforms: Platform[] | null;
  /** Address of a picture or GIF from the library's README, null when there is no suitable one. */
  preview: string | null;
}

export interface SiteCategory extends Omit<Category, "libraries"> {
  libraries: SiteLibrary[];
}

/** The shape of data/data.json. */
export interface SiteData {
  updatedAt: string;
  categories: SiteCategory[];
}
