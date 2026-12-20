import "server-only";

import type { Locale } from "@/i18n/locale";
import type { Library } from "@/server/library/library";
import { normalizeForSearch } from "@/server/library/search-text";
import type { Recommendation } from "@/shared/recommendations";

import type { RecommendationProvider } from "./provider";

/** Thrown when the user has no read books, so there is nothing to recommend from. */
export class NoReadingHistoryError extends Error {
  constructor() {
    super("The user has no read books.");
    this.name = "NoReadingHistoryError";
  }
}

/** Recommendations of what to read next, generated on demand and never stored. */
export type Recommendations = {
  /**
   * Recommendations from the user's reading history, in `locale`, without
   * books already in their library. Throws `NoReadingHistoryError` without
   * read books, and `RecommendationProviderError` when the AI fails.
   */
  recommend(userId: string, locale: Locale): Promise<Recommendation[]>;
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
      if (history.length === 0) throw new NoReadingHistoryError();

      const excludeTitles = books.map((book) => book.title);
      const recommendations = await provider.recommend({
        history,
        excludeTitles: excludeTitles.slice(0, maxExcludedTitles),
        locale,
      });

      // The AI may ignore the exclusions: drop what's already in the library (and repeats).
      const seen = new Set(excludeTitles.map(normalizeForSearch));
      return recommendations.filter(({ title }) => {
        const key = normalizeForSearch(title);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    },
  };
}
