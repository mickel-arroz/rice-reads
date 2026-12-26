// The BFF's error contract, shared by the route handlers and the browser's
// `apiFetch`. Each code's message lives under `ApiErrors` in both catalogs.

/** Every error the BFF can answer with. Clients branch on these, never on messages. */
export const apiErrorCodes = [
  "INVALID_INPUT",
  "UNAUTHORIZED",
  "NOT_FOUND",
  "INVALID_STATUS",
  "NO_READING_HISTORY",
  "RECOMMENDATIONS_UNAVAILABLE",
  "RECOMMENDATIONS_FAILED",
  "BOOK_UNKNOWN_TO_AI",
  "FILE_TOO_LARGE",
  "UNSUPPORTED_IMAGE",
  "COLLECTION_NAME_TAKEN",
] as const;
export type ApiErrorCode = (typeof apiErrorCodes)[number];

/** The body of every BFF error response. */
export type ApiErrorBody = { error: { code: ApiErrorCode; message: string } };
