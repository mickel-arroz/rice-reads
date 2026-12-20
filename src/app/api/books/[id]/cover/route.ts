import { apiError } from "@/app/api/_lib/errors";
import { withUser } from "@/app/api/_lib/with-user";
import type { CoverChange } from "@/server/library/book-covers";
import { getRuntime } from "@/server/runtime";
import type { Book } from "@/shared/books";
import type { ApiErrorCode } from "@/shared/api-errors";
import { coverLimits } from "@/shared/covers";

type Context = RouteContext<"/api/books/[id]/cover">;

const errorByReason = {
  "not-found": "NOT_FOUND",
  "too-large": "FILE_TOO_LARGE",
  "not-an-image": "UNSUPPORTED_IMAGE",
} as const satisfies Record<Extract<CoverChange, { ok: false }>["reason"], ApiErrorCode>;

/** Room for the multipart boundaries and headers around the file. */
const multipartOverhead = 64 * 1024;

/**
 * Sets the book's Portada from the multipart field `cover` (an image up to
 * 4 MB, judged by its content) and returns the book. 413 if it is too big,
 * 415 if it isn't an image, 404 if the user has no such book.
 */
export const PUT = withUser<Context>(async (request, user, { params }) => {
  const { id } = await params;
  // Refuse an oversized body before buffering it.
  if (Number(request.headers.get("content-length")) > coverLimits.maxBytes + multipartOverhead) {
    return apiError(request, "FILE_TOO_LARGE");
  }
  const form = await request.formData().catch(() => null);
  const file = form?.get("cover");
  if (!(file instanceof File)) return apiError(request, "INVALID_INPUT");
  if (file.size > coverLimits.maxBytes) return apiError(request, "FILE_TOO_LARGE");

  const { covers, library } = await getRuntime();
  const change = await covers.replace(user.id, id, new Uint8Array(await file.arrayBuffer()));
  if (!change.ok) return apiError(request, errorByReason[change.reason]);
  return bookResponse(request, await library.getBook(user.id, id));
});

/** Leaves the book without a Portada and returns it; 404 if the user has no such book. */
export const DELETE = withUser<Context>(async (request, user, { params }) => {
  const { id } = await params;
  const { covers, library } = await getRuntime();
  if (!(await covers.remove(user.id, id))) return apiError(request, "NOT_FOUND");
  return bookResponse(request, await library.getBook(user.id, id));
});

/** The book after the change; it may have been deleted meanwhile. */
function bookResponse(request: Request, book: Book | null): Response {
  return book ? Response.json(book) : apiError(request, "NOT_FOUND");
}
