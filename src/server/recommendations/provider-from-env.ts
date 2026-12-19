import "server-only";

import { connectGemini } from "./gemini";
import { createMockRecommendationProvider } from "./mock";
import type { RecommendationProvider } from "./provider";

/**
 * The provider `RECOMMENDATION_PROVIDER` picks: `gemini` (Google AI Studio,
 * needs `GEMINI_API_KEY`; `GEMINI_MODEL` optional) or `mock` (the default).
 * Nothing else in the flow changes with it.
 */
export function recommendationProviderFromEnv(
  env: Record<string, string | undefined>,
): RecommendationProvider {
  const choice = env.RECOMMENDATION_PROVIDER || "mock";
  if (choice === "mock") return createMockRecommendationProvider();
  if (choice === "gemini") {
    if (!env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is required when RECOMMENDATION_PROVIDER=gemini.");
    return connectGemini({ apiKey: env.GEMINI_API_KEY, model: env.GEMINI_MODEL || undefined });
  }
  throw new Error(`Unknown RECOMMENDATION_PROVIDER "${choice}": use "mock" or "gemini".`);
}
