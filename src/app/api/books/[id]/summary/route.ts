import { requestLocale } from "@/app/api/_lib/messages";
import { outcomeResponse } from "@/app/api/_lib/respond";
import { withUser } from "@/app/api/_lib/with-user";
import { getRuntime } from "@/server/runtime";

/**
 * Has the AI write the book's Resumen IA, in the request's language, and
 * returns the book. A book that has one (or is getting it) comes back as it
 * is. 422 `BOOK_UNKNOWN_TO_AI` if the AI doesn't know it, 503/502 if it fails.
 */
export const POST = withUser<RouteContext<"/api/books/[id]/summary">>(async (request, user, { params }) => {
  const { id } = await params;
  const { bookSummaries } = await getRuntime();
  return outcomeResponse(request, await bookSummaries.summarize(user.id, id, requestLocale(request)));
});
