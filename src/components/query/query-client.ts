import { MutationCache, QueryClient, type QueryKey } from "@tanstack/react-query";

import type es from "@/i18n/messages/es.json";
import { ApiError } from "@/lib/api-client";

import { QUERY_CACHE_MAX_AGE_MS } from "./query-persistence";

declare module "@tanstack/react-query" {
  interface Register {
    mutationMeta: {
      /** Query keys to invalidate once the mutation succeeds (a prefix matches every key below it). */
      invalidates?: readonly QueryKey[];
      /**
       * The `Toasts` message that confirms the change once it succeeds (see
       * `MutationToasts`), or a function of the mutation's variables picking one.
       */
      toast?: ToastKey | ((variables: unknown) => ToastKey);
    };
  }
}

/** A message of the `Toasts` group of the catalogs. */
export type ToastKey = keyof (typeof es)["Toasts"];

/** How often a visible tab refetches what it shows, to pick up other devices' changes. */
const SYNC_INTERVAL_MS = 30_000;

/**
 * The app's single QueryClient. Mutations declare what they make stale in
 * `meta.invalidates`; the mutation cache invalidates it in one place (and
 * `syncAcrossTabs` tells the other tabs). Queries refetch on their own to
 * pick up changes made elsewhere.
 */
export function makeQueryClient(): QueryClient {
  const queryClient: QueryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5_000,
        // Kept as long as the saved cache, so a book seen days ago still opens offline.
        gcTime: QUERY_CACHE_MAX_AGE_MS,
        // Other devices' changes arrive by polling (ADR 0004), only while the
        // tab is visible.
        refetchInterval: SYNC_INTERVAL_MS,
        refetchIntervalInBackground: false,
        // Coming back to the tab or the network may mean missed changes, so
        // refetch even if the data is younger than `staleTime`.
        refetchOnWindowFocus: "always",
        refetchOnReconnect: "always",
        // A 4xx (not found, invalid, signed out) won't change by retrying.
        retry: (failureCount, error) =>
          !(error instanceof ApiError && error.status < 500) && failureCount < 2,
      },
    },
    mutationCache: new MutationCache({
      onSuccess: async (_data, _variables, _context, mutation) => {
        const keys = mutation.meta?.invalidates ?? [];
        await Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      },
    }),
  });
  return queryClient;
}
