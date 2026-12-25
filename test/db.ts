import { openPglite } from "@/server/db/client";

/**
 * A fresh in-memory Postgres (PGlite) with every Drizzle migration applied, for
 * tests of backend modules. Close it when done.
 */
export function createTestDb() {
  return openPglite("memory://");
}
