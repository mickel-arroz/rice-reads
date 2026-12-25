import type { QueryClient } from "@tanstack/react-query";

import { forgetQueryCache } from "@/components/query/query-persistence";

/** Serwist's precache (app shell and offline page): it holds nothing about the user. */
const PRECACHE_PREFIX = "serwist-precache";

/**
 * Deletes everything the device kept of the signed-in user to read offline:
 * the saved query cache and the service worker's runtime caches (visited
 * pages). Called on sign-out, so the next person on the device sees nothing.
 */
export async function clearOfflineData(queryClient?: QueryClient): Promise<void> {
  await forgetQueryCache(queryClient);
  if (typeof caches === "undefined") return;
  const names = await caches.keys();
  await Promise.all(names.filter((name) => !name.startsWith(PRECACHE_PREFIX)).map((name) => caches.delete(name)));
}
