import { defineConfig } from "@playwright/test";

// Captures the README screenshots: `pnpm screenshots` (with `pnpm build` first
// it serves the production build; set SCREENSHOTS_DEV=1 to use `pnpm dev`).
// Same throwaway services as the E2E: in-memory database, covers and mock AI.

const port = Number(process.env.PORT ?? 3000);
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: ".",
  testMatch: "capture.spec.ts",
  workers: 1,
  timeout: 120_000,
  reporter: "list",
  use: { baseURL, locale: "es-ES" },
  webServer: {
    command: process.env.SCREENSHOTS_DEV ? `pnpm dev --port ${port}` : `pnpm start --port ${port}`,
    url: baseURL,
    reuseExistingServer: true,
    timeout: 120_000,
    env: {
      PGLITE_DATA_DIR: "memory://",
      BETTER_AUTH_SECRET: "screenshots-only-secret-not-used-anywhere-else",
      BETTER_AUTH_URL: baseURL,
      COVER_STORAGE: "memory",
      RECOMMENDATION_PROVIDER: "mock",
    },
  },
});
