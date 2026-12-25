import { defineConfig, devices } from "@playwright/test";
import { normalizeBasePath } from "./src/site/base-path.ts";

const PORT = 4173;
const base = `${normalizeBasePath(process.env.SITE_BASE_PATH)}/`;
const baseURL = `http://localhost:${PORT}${base}`;
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "tests/ui",
  // Vitest takes *.test.ts and *.spec.ts, these files are not for it.
  testMatch: "*.ui.ts",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  use: { baseURL, trace: "on-first-retry" },
  projects: [{ name: "chromium", use: devices["Desktop Chrome"] }],
  webServer: {
    command: `npx vite preview --outDir out --base ${base} --port ${PORT} --strictPort`,
    url: baseURL,
    reuseExistingServer: false,
  },
});
