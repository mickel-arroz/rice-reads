import "server-only";

import { connectGemini } from "./gemini";
import { createMockRecommendationProvider } from "./mock";
import type { RecommendationProvider } from "./provider";

/**
 * The provider `RECOMMENDATION_PROVIDER` picks: `gemini` (Google AI Studio,
 * needs `GEMINI_API_KEY`; `GEMINI_MODEL` optional) or `mock`. Unset, it is
 * `mock` locally and `gemini` on Vercel, so a production deploy without its
 * key fails at startup (like the database and the covers) instead of quietly
 * serving the mock. Nothing else in the flow changes with it.
 */
export function recommendationProviderFromEnv(
  env: Record<string, string | undefined>,
): RecommendationProvider {
  const choice = env.RECOMMENDATION_PROVIDER || (env.VERCEL ? "gemini" : "mock");
  if (choice === "mock") return createMockRecommendationProvider();
  if (choice === "gemini") {
    if (!env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is required when RECOMMENDATION_PROVIDER=gemini.");
    return connectGemini({ apiKey: env.GEMINI_API_KEY, model: env.GEMINI_MODEL || undefined });
  }
  throw new Error(`Unknown RECOMMENDATION_PROVIDER "${choice}": use "mock" or "gemini".`);
}
