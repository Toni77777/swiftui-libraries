import type { MetadataRoute } from "next";
import data from "../data/data.json";
import { siteAddress } from "../src/site/base-path.ts";
import { categoryPath, pagedChips } from "../src/site/model/categories.ts";

// A static export writes sitemap.xml only with this line.
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const { SITE_ORIGIN, SITE_BASE_PATH } = process.env;
  const paths = ["/", ...pagedChips(data).map(({ slug }) => categoryPath(slug))];
  return paths.map((path) => ({
    url: siteAddress(SITE_ORIGIN, SITE_BASE_PATH, path),
    lastModified: data.updatedAt,
  }));
}
