import type { MetadataRoute } from "next";
import data from "../data/data.json";
import { siteAddress } from "../src/site/base-path.ts";

// A static export writes sitemap.xml only with this line.
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const { SITE_ORIGIN, SITE_BASE_PATH } = process.env;
  return [{ url: siteAddress(SITE_ORIGIN, SITE_BASE_PATH), lastModified: data.updatedAt }];
}
