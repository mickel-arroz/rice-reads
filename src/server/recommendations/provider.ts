import "server-only";

import type { Locale } from "@/i18n/locale";
import type { CategoryCode } from "@/shared/categories";
import type { Recommendation } from "@/shared/recommendations";

/** A book of the user's reading history, as a provider sees it. */
export type ReadBook = { title: string; author: string; categories: CategoryCode[] };

/** What a provider recommends from. */
export type RecommendationRequest = {
  /** The user's reading history (their read books); never empty. */
  history: ReadBook[];
  /** Titles already in the user's library: never recommend them. */
  excludeTitles: string[];
  /** The app's language: synopses come back in it. */
  locale: Locale;
};

/**
 * The port behind which the AI lives. The business logic doesn't know which
 * provider answers: Google AI Studio (Gemini) or the deterministic mock, picked
 * with `RECOMMENDATION_PROVIDER`.
 */
export type RecommendationProvider = {
  /** Throws `RecommendationProviderError` when it can't give a valid answer. */
  recommend(request: RecommendationRequest): Promise<Recommendation[]>;
};

/**
 * Why a provider failed:
 * - `unavailable`: the AI is down, overloaded, timed out or out of quota; retrying later may work.
 * - `failed`: it answered something outside the contract, or rejected the request
 *   (e.g. a bad API key); retrying won't help until someone fixes it.
 */
export type RecommendationFailure = "unavailable" | "failed";

/** The controlled error of every provider. */
export class RecommendationProviderError extends Error {
  constructor(
    readonly failure: RecommendationFailure,
    options?: { cause?: unknown },
  ) {
    super(`Recommendation provider failed: ${failure}`, options);
    this.name = "RecommendationProviderError";
  }
}
