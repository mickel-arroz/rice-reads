import { MutationCache, QueryClient, type QueryKey } from "@tanstack/react-query";

import { ApiError } from "@/lib/api-client";

declare module "@tanstack/react-query" {
  interface Register {
    mutationMeta: {
      /** Query keys to invalidate once the mutation succeeds (a prefix matches every key below it). */
      invalidates?: readonly QueryKey[];
    };
  }
}

/**
 * The app's single QueryClient. Mutations declare what they make stale in
 * `meta.invalidates`; the mutation cache invalidates it in one place, so
 * cross-tab sync can hook in here too.
 */
export function makeQueryClient(): QueryClient {
  const queryClient: QueryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5_000,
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
