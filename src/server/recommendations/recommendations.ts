import "server-only";

import type { Locale } from "@/i18n/locale";
import type { Library } from "@/server/library/library";
import { normalizeText } from "@/shared/text";
import { failure, success, type Outcome } from "@/shared/outcome";
import type { Recommendation } from "@/shared/recommendations";

import { RecommendationProviderError, type RecommendationFailure, type RecommendationProvider } from "./provider";

/** Why there are no recommendations: no read books to start from, or the AI failed. */
export type RecommendationsFailure = "no-history" | RecommendationFailure;

/** Recommendations of what to read next, generated on demand and never stored. */
export type Recommendations = {
  /**
   * Recommendations from the user's reading history, in `locale`, without
   * books already in their library; `no-history` without read books, or the
   * provider's failure (`unavailable`, `failed`).
   */
  recommend(userId: string, locale: Locale): Promise<Outcome<Recommendation[], RecommendationsFailure>>;
};

// Keeps the prompt (and the AI quota) bounded for large libraries.
const maxHistory = 50;
const maxExcludedTitles = 300;

export function createRecommendations({
  library,
  provider,
}: {
  library: Library;
  provider: RecommendationProvider;
}): Recommendations {
  return {
    async recommend(userId, locale) {
      const books = await library.listBooks(userId);
      const history = books
        .filter((book) => book.readingStatus === "read")
        .slice(0, maxHistory)
        .map(({ title, author, categories }) => ({ title, author, categories }));
      if (history.length === 0) return failure("no-history");

      const excludeTitles = books.map((book) => book.title);
      let recommendations: Recommendation[];
      try {
        recommendations = await provider.recommend({
          history,
          excludeTitles: excludeTitles.slice(0, maxExcludedTitles),
          locale,
        });
      } catch (error) {
        // The provider's error stays here: only its failure code leaves the backend.
        if (!(error instanceof RecommendationProviderError)) throw error;
        console.error("[recommendations]", error, error.cause);
        return failure(error.failure);
      }

      // The AI may ignore the exclusions: drop what's already in the library (and repeats).
      const seen = new Set(excludeTitles.map(normalizeText));
      return success(
        recommendations.filter(({ title }) => {
          const key = normalizeText(title);
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        }),
      );
    },
  };
}
