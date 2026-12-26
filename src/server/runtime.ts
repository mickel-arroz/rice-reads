import "server-only";

import { authConfigFromEnv, createAuth, type Auth, type AuthConfig } from "@/server/auth/auth";
import { coverStorageFromEnv, createMemoryCoverStorage, type CoverStorage } from "@/server/covers/cover-storage";
import { connectNeon, openPglite, type Db } from "@/server/db/client";
import { createCollections, type Collections } from "@/server/library/collections";
import { createLibrary, type Library } from "@/server/library/library";
import { createBookSummaries, type BookSummaries } from "@/server/recommendations/book-summaries";
import { coverFinderFromEnv, noCoverFinder, type CoverFinder } from "@/server/recommendations/cover-finder";
import { createMockRecommendationProvider } from "@/server/recommendations/mock";
import { createNextReads, type NextReads } from "@/server/recommendations/next-reads";
import type { RecommendationProvider } from "@/server/recommendations/provider";
import { recommendationProviderFromEnv } from "@/server/recommendations/provider-from-env";
import { createRecommendations, type Recommendations } from "@/server/recommendations/recommendations";

/** The backend's shared services, built once per process from the environment. */
export type Runtime = {
  db: Db;
  auth: Auth;
  library: Library;
  collections: Collections;
  coverStorage: CoverStorage;
  recommendations: Recommendations;
  nextReads: NextReads;
  bookSummaries: BookSummaries;
};

/** The external adapters a runtime can swap; each defaults to its in-memory or mock fake. */
export type RuntimeAdapters = {
  coverStorage?: CoverStorage;
  recommendationProvider?: RecommendationProvider;
  coverFinder?: CoverFinder;
};

// Kept on globalThis so every Next.js bundle (pages, route handlers) and every
// hot reload in development share one database connection.
const runtimeKey = Symbol.for("rice-reads.runtime");
const store = globalThis as { [runtimeKey]?: Promise<Runtime> };

export function getRuntime(): Promise<Runtime> {
  store[runtimeKey] ??= createRuntime(process.env);
  return store[runtimeKey];
}

/** Replaces the runtime, so integration tests run against their own database. */
export function setRuntime(runtime: Runtime): void {
  store[runtimeKey] = Promise.resolve(runtime);
}

async function createRuntime(env: NodeJS.ProcessEnv): Promise<Runtime> {
  const { db } = await openDatabase(env);
  return buildRuntime(db, authConfigFromEnv(env), {
    coverStorage: coverStorageFromEnv(env),
    recommendationProvider: recommendationProviderFromEnv(env),
    coverFinder: coverFinderFromEnv(env),
  });
}

/** Every backend service on top of one database, with fake adapters unless told otherwise. */
export function buildRuntime(
  db: Db,
  authConfig: AuthConfig,
  {
    coverStorage = createMemoryCoverStorage(),
    recommendationProvider = createMockRecommendationProvider(),
    coverFinder = noCoverFinder,
  }: RuntimeAdapters = {},
): Runtime {
  const libraryOn = (connection: Db) => createLibrary(connection, coverStorage);
  const library = libraryOn(db);
  return {
    db,
    auth: createAuth(db, authConfig),
    library,
    collections: createCollections(db),
    coverStorage,
    recommendations: createRecommendations({ library, provider: recommendationProvider }),
    nextReads: createNextReads({ db, libraryOn, provider: recommendationProvider, coverFinder }),
    bookSummaries: createBookSummaries({ db, library, provider: recommendationProvider }),
  };
}

/**
 * Neon when `DATABASE_URL` is set. Otherwise a local PGlite database with the
 * migrations applied, in `PGLITE_DATA_DIR` (default `.pglite/`; `memory://`
 * keeps it in memory), so development and E2E need no external service.
 */
function openDatabase(env: NodeJS.ProcessEnv) {
  if (env.DATABASE_URL) return connectNeon(env.DATABASE_URL);
  if (env.VERCEL) throw new Error("DATABASE_URL is required on Vercel.");
  const dataDir = env.PGLITE_DATA_DIR || ".pglite";
  console.info(`[db] DATABASE_URL is not set: using a local PGlite database (${dataDir}).`);
  return openPglite(dataDir);
}
