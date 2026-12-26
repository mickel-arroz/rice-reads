import type { ApiErrorBody, ApiErrorCode } from "@/shared/api-errors";

import { requestMessages } from "./messages";

const statusByCode = {
  INVALID_INPUT: 400,
  UNAUTHORIZED: 401,
  NOT_FOUND: 404,
  INVALID_STATUS: 400,
  NO_READING_HISTORY: 409,
  RECOMMENDATIONS_UNAVAILABLE: 503,
  RECOMMENDATIONS_FAILED: 502,
  BOOK_UNKNOWN_TO_AI: 422,
  FILE_TOO_LARGE: 413,
  UNSUPPORTED_IMAGE: 415,
  COLLECTION_NAME_TAKEN: 409,
} as const satisfies Record<ApiErrorCode, number>;

/**
 * The uniform error response: the HTTP status that matches `code`, and a body
 * with the stable `code` plus its message in the request's language (the
 * `NEXT_LOCALE` cookie, else `Accept-Language`). Clients branch on `code`.
 */
export function apiError(request: Request, code: ApiErrorCode): Response {
  const body: ApiErrorBody = { error: { code, message: requestMessages(request).ApiErrors[code] } };
  return Response.json(body, { status: statusByCode[code] });
}
