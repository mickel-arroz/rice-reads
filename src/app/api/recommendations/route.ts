import { requestLocale } from "@/app/api/_lib/messages";
import { outcomeResponse } from "@/app/api/_lib/respond";
import { withUser } from "@/app/api/_lib/with-user";
import { getRuntime } from "@/server/runtime";
import { success } from "@/shared/outcome";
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
  const outcome = await recommendations.recommend(user.id, requestLocale(request));
  return outcomeResponse(
    request,
    outcome.ok ? success<RecommendationsResponse>({ recommendations: outcome.value }) : outcome,
  );
});
