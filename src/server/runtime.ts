import "server-only";

import { authConfigFromEnv, createAuth, type Auth, type AuthConfig } from "@/server/auth/auth";
import { coverStorageFromEnv, createMemoryCoverStorage, type CoverStorage } from "@/server/covers/cover-storage";
import { connectNeon, openPglite, type Db } from "@/server/db/client";
import { createBookCovers, type BookCovers } from "@/server/library/book-covers";
import { createCollections, type Collections } from "@/server/library/collections";
import { createLibrary, type Library } from "@/server/library/library";

/** The backend's shared services, built once per process from the environment. */
export type Runtime = {
  db: Db;
  auth: Auth;
  library: Library;
  collections: Collections;
  covers: BookCovers;
  coverStorage: CoverStorage;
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
  return buildRuntime(db, authConfigFromEnv(env), coverStorageFromEnv(env));
}

/** Every backend service on top of one database (and in-memory covers unless told otherwise). */
export function buildRuntime(
  db: Db,
  authConfig: AuthConfig,
  coverStorage: CoverStorage = createMemoryCoverStorage(),
): Runtime {
  return {
    db,
    auth: createAuth(db, authConfig),
    library: createLibrary(db, coverStorage),
    collections: createCollections(db),
    covers: createBookCovers(db, coverStorage),
    coverStorage,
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
