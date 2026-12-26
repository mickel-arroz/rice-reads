import "server-only";

import type { Locale } from "@/i18n/locale";
import type { Rating } from "@/shared/books";
import { failure, success, type Outcome } from "@/shared/outcome";
import type { Recommendation } from "@/shared/recommendations";

/** A book of the user's reading history, as a provider sees it, with what they thought of it. */
export type ReadBook = { title: string; author: string; rating?: Rating };

/** What a provider recommends from. */
export type RecommendationRequest = {
  /** The user's reading history (their read books); never empty. */
  history: ReadBook[];
  /** Titles already in the user's library: never recommend them. */
  excludeTitles: string[];
  /** The app's language: synopses come back in it. */
  locale: Locale;
};

/** What a provider picks the next read from. */
export type NextReadRequest = {
  /** The book just read. */
  finished: ReadBook;
  /** The rest of what the user read or gave up on (`abandoned`), the rated ones first. */
  history: (ReadBook & { abandoned: boolean })[];
  /** What they are reading now: the next read comes after these. */
  reading: { title: string; author: string }[];
  /** The books of their library to choose from; if there are none, the AI finds one outside it. */
  candidates: { title: string; author: string }[];
  /** Every title of the library: a book from outside must not be one of them. */
  excludeTitles: string[];
  locale: Locale;
};

/** The next read: the index of one of the candidates or, without candidates, a book from outside. */
export type NextReadChoice = { reason: string } & ({ candidate: number } | { book: Recommendation });

/** The book to summarize. */
export type SummaryRequest = { title: string; author: string; locale: Locale };

/**
 * The port behind which the AI lives. The business logic doesn't know which
 * provider answers: Google AI Studio (Gemini) or the deterministic mock, picked
 * with `RECOMMENDATION_PROVIDER`.
 */
export type RecommendationProvider = {
  /** Throws `RecommendationProviderError` when it can't give a valid answer. */
  recommend(request: RecommendationRequest): Promise<Recommendation[]>;
  /** The one book to read next. Throws like `recommend`. */
  chooseNext(request: NextReadRequest): Promise<NextReadChoice>;
  /** A short spoiler-free paragraph on a book, or null if the AI doesn't know it. Throws like `recommend`. */
  summarize(request: SummaryRequest): Promise<string | null>;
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

/** What `ask` answers, or why the AI couldn't. The provider's error is logged here and goes no further. */
export async function askProvider<T>(ask: () => Promise<T>): Promise<Outcome<T, RecommendationFailure>> {
  try {
    return success(await ask());
  } catch (error) {
    if (!(error instanceof RecommendationProviderError)) throw error;
    console.error("[recommendations]", error, error.cause);
    return failure(error.failure);
  }
}
