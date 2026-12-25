import { queryOptions } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api-client";
import type { RecommendationsResponse } from "@/shared/recommendations";

/** Query keys of the recommendations: one list per language. */
export const recommendationKeys = {
  all: ["recommendations"] as const,
  list: (locale: string) => [...recommendationKeys.all, "list", locale] as const,
};

/**
 * Recommendations in `locale`, generated only when the user asks (`refetch()`):
 * every request spends AI quota, so this query never runs on its own, never
 * refreshes in the background and never retries. The last answer stays in the
 * cache for the session (the server doesn't store it).
 */
export function recommendationsQuery(locale: string) {
  return queryOptions({
    queryKey: recommendationKeys.list(locale),
    queryFn: async () =>
      (await apiFetch<RecommendationsResponse>("/api/recommendations", { method: "POST" })).recommendations,
    enabled: false,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
    refetchInterval: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}
