import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import type { QueryClient } from "@tanstack/react-query";
import type { PersistQueryClientOptions } from "@tanstack/react-query-persist-client";
import { del, get, set } from "idb-keyval";

/** The IndexedDB entry (idb-keyval's default store) that holds the query cache. */
export const QUERY_CACHE_KEY = "rice-reads-query-cache";

/** How long a saved library is still shown offline. Queries live as long in memory (`gcTime`). */
export const QUERY_CACHE_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 7;

/**
 * Saves the query cache in IndexedDB, so the library opens offline (ADR 0005).
 * Created lazily: IndexedDB only exists in the browser.
 */
export const queryPersister = createAsyncStoragePersister({
  storage: { getItem: get, setItem: set, removeItem: del },
  key: QUERY_CACHE_KEY,
  throttleTime: 1_000,
});

/**
 * Persistence options for the signed-in user. The user id is the cache's
 * `buster`: a cache saved for anybody else is thrown away instead of shown.
 */
export function persistOptionsFor(userId: string): Omit<PersistQueryClientOptions, "queryClient"> {
  return {
    persister: queryPersister,
    maxAge: QUERY_CACHE_MAX_AGE_MS,
    buster: userId,
  };
}

/** Empties the in-memory cache and the saved one (on sign-out). */
export async function forgetQueryCache(queryClient?: QueryClient): Promise<void> {
  queryClient?.clear();
  await queryPersister.removeClient();
}
