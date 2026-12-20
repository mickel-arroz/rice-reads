import { apiError } from "@/app/api/_lib/errors";
import { requestLocale } from "@/app/api/_lib/messages";
import { withUser } from "@/app/api/_lib/with-user";
import { RecommendationProviderError } from "@/server/recommendations/provider";
import { NoReadingHistoryError } from "@/server/recommendations/recommendations";
import { getRuntime } from "@/server/runtime";
import type { RecommendationsResponse } from "@/shared/recommendations";

/**
 * Generates recommendations from the session user's reading history, in the
 * request's language, without books already in their library: `{ recommendations }`.
 * Nothing is stored. 409 `NO_READING_HISTORY` without read books; 503
 * `RECOMMENDATIONS_UNAVAILABLE` when the AI is down or out of quota; 502
 * `RECOMMENDATIONS_FAILED` when it answers outside the contract.
 */
export const POST = withUser(async (request, user) => {
  const { recommendations } = await getRuntime();
  try {
    const body: RecommendationsResponse = {
      recommendations: await recommendations.recommend(user.id, requestLocale(request)),
    };
    return Response.json(body);
  } catch (error) {
    if (error instanceof NoReadingHistoryError) return apiError(request, "NO_READING_HISTORY");
    if (error instanceof RecommendationProviderError) {
      console.error("[recommendations]", error, error.cause);
      return apiError(request, error.failure === "unavailable" ? "RECOMMENDATIONS_UNAVAILABLE" : "RECOMMENDATIONS_FAILED");
    }
    throw error;
  }
});
