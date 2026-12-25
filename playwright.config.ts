import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PORT ?? 3000);
const baseURL = `http://localhost:${port}`;
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./e2e",
  // Locally, every route is compiled once before the tests (see warm-up.ts).
  globalSetup: "./e2e/warm-up.ts",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  // Locally the tests share one `pnpm dev`, whose compiler and in-memory
  // database are slower than the production build: two workers keep it
  // responsive, and a test gets more time.
  workers: isCI ? 1 : 2,
  timeout: isCI ? 30_000 : 60_000,
  expect: { timeout: isCI ? 5_000 : 10_000 },
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    { name: "mobile-android", use: { ...devices["Pixel 7"] } },
    { name: "mobile-ios", use: { ...devices["iPhone 15"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    // CI runs `pnpm build` beforehand and tests the production server.
    command: isCI ? `pnpm start --port ${port}` : `pnpm dev --port ${port}`,
    url: baseURL,
    reuseExistingServer: !isCI,
    timeout: 120_000,
    // No external services: without DATABASE_URL the server uses an in-memory
    // PGlite database with the migrations applied (fresh on every start), and
    // Better Auth gets a throwaway secret and this server's URL.
    env: {
      PGLITE_DATA_DIR: "memory://",
      BETTER_AUTH_SECRET: "e2e-only-secret-not-used-anywhere-else",
      BETTER_AUTH_URL: baseURL,
      // Covers stay in memory and the app serves them at /api/covers/*: no Blob store.
      COVER_STORAGE: "memory",
      // Recommendations come from the deterministic mock: no Gemini, no quota.
      RECOMMENDATION_PROVIDER: "mock",
    },
  },
});
