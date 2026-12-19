import type { CategoryCode } from "./categories";

// The recommendation contract shared by the backend, the BFF and the screens.

/** A book the AI suggests reading. It isn't in the library until the user adds it. */
export type Recommendation = {
  title: string;
  author: string;
  /** Thema codes, at least one. */
  categories: CategoryCode[];
  /** A short synopsis in the app's language. */
  synopsis: string;
};

/** What `POST /api/recommendations` answers with. */
export type RecommendationsResponse = { recommendations: Recommendation[] };

/**
 * A title compared without case, accents or surrounding spaces, to tell
 * whether a recommendation is already in the library.
 */
export function titleKey(title: string): string {
  return title.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}
