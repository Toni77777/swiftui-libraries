import type { NextConfig } from "next";
import { normalizeBasePath } from "./src/site/base-path.ts";

const config: NextConfig = {
  output: "export",
  // Writes /category/chart/index.html instead of /category/chart.html, which GitHub Pages needs.
  trailingSlash: true,
  basePath: normalizeBasePath(process.env.SITE_BASE_PATH),
};

export default config;
