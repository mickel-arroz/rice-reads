import type { CoverImageFailure } from "@/server/covers/cover-image";
import type { NameTaken } from "@/server/library/collections";
import type { InvalidCursor, NotFound, RatingViolation } from "@/server/library/library";
import type { SummaryFailure } from "@/server/recommendations/book-summaries";
import type { RecommendationsFailure } from "@/server/recommendations/recommendations";
import type { ApiErrorCode } from "@/shared/api-errors";
import type { StatusViolation } from "@/shared/book-status";
import type { Outcome } from "@/shared/outcome";

import { apiError } from "./errors";

/** Every failure code the backend returns. */
type DomainFailure =
  | NotFound
  | InvalidCursor
  | StatusViolation
  | RatingViolation
  | NameTaken
  | RecommendationsFailure
  | SummaryFailure
  | CoverImageFailure;

/** The one place that turns a backend failure into the BFF's error code. */
const apiErrorByFailure = {
  "not-found": "NOT_FOUND",
  "invalid-cursor": "INVALID_INPUT",
  wantedHasNoReadingStatus: "INVALID_STATUS",
  readingStatusRequired: "INVALID_STATUS",
  loanRequired: "INVALID_STATUS",
  loanOnlyWhenLent: "INVALID_STATUS",
  ratingOnlyWhenFinished: "INVALID_STATUS",
  "name-taken": "COLLECTION_NAME_TAKEN",
  "no-history": "NO_READING_HISTORY",
  unavailable: "RECOMMENDATIONS_UNAVAILABLE",
  failed: "RECOMMENDATIONS_FAILED",
  "unknown-book": "BOOK_UNKNOWN_TO_AI",
  "too-large": "FILE_TOO_LARGE",
  "not-an-image": "UNSUPPORTED_IMAGE",
} as const satisfies Record<DomainFailure, ApiErrorCode>;

/**
 * A backend `Outcome` as the BFF's response: the value as JSON (with `status`,
 * 200 by default; 204 sends no body), or the failure's uniform error.
 */
export function outcomeResponse<T>(
  request: Request,
  outcome: Outcome<T, DomainFailure>,
  { status = 200 }: { status?: number } = {},
): Response {
  if (!outcome.ok) return apiError(request, apiErrorByFailure[outcome.error]);
  return status === 204 ? new Response(null, { status }) : Response.json(outcome.value, { status });
}
