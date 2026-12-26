import type { FullConfig } from "@playwright/test";

// `pnpm dev` compiles each route the first time it is requested, which can
// take longer than a test's timeout on a cold start. Locally, before any test
// runs, every page and BFF route is requested once (signed out: a redirect or
// a 401 compiles it just the same). CI tests the production build: nothing to warm.

const anyId = "00000000-0000-4000-8000-000000000000";
const pages = [
  "/",
  "/login",
  "/register",
  "/about",
  "/library",
  "/library/new",
  "/library/loans",
  "/library/collections",
  `/library/${anyId}`,
  "/recommendations",
  "/~offline",
];
const api: [method: string, path: string][] = [
  ["GET", "/api/auth/get-session"],
  ["GET", "/api/health"],
  ["GET", "/api/books/authors"],
  ["GET", "/api/books"],
  ["GET", `/api/books/${anyId}`],
  ["PUT", `/api/books/${anyId}/cover`],
  ["POST", `/api/books/${anyId}/summary`],
  ["GET", "/api/next-read"],
  ["POST", "/api/next-read/book"],
  ["GET", "/api/collections"],
  ["PATCH", `/api/collections/${anyId}`],
  ["PUT", `/api/collections/${anyId}/books/${anyId}`],
  ["GET", `/api/covers/${anyId}/${anyId}.webp`],
  ["POST", "/api/recommendations"],
];

export default async function warmUp(config: FullConfig) {
  if (process.env.CI) return;
  const baseURL = config.webServer?.url;
  if (!baseURL) return;
  // One at a time: the dev server compiles in a single queue anyway.
  for (const path of pages) await fetch(new URL(path, baseURL), { redirect: "manual" });
  for (const [method, path] of api) await fetch(new URL(path, baseURL), { method, redirect: "manual" });
}
