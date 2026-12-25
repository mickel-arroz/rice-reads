import { readJsonBody } from "@/app/api/_lib/json-body";
import { outcomeResponse } from "@/app/api/_lib/respond";
import { withUser } from "@/app/api/_lib/with-user";
import { getRuntime } from "@/server/runtime";
import { bookChangesSchema } from "@/shared/books";

type Context = RouteContext<"/api/books/[id]">;

/** One of the session user's books; 404 if it doesn't exist or belongs to someone else. */
export const GET = withUser<Context>(async (request, user, { params }) => {
  const { id } = await params;
  const { library } = await getRuntime();
  return outcomeResponse(request, await library.getBook(user.id, id));
});

/**
 * Edits a book with any subset of its fields (`bookChangesSchema`) and returns
 * it; 400 `INVALID_STATUS` if the resulting status breaks a rule.
 */
export const PATCH = withUser<Context>(async (request, user, { params }) => {
  const { id } = await params;
  const body = await readJsonBody(request, bookChangesSchema);
  if (!body.ok) return body.response;
  const { library } = await getRuntime();
  return outcomeResponse(request, await library.updateBook(user.id, id, body.data));
});

/** Deletes a book: 204, or 404 if the user has no such book. */
export const DELETE = withUser<Context>(async (request, user, { params }) => {
  const { id } = await params;
  const { library } = await getRuntime();
  return outcomeResponse(request, await library.removeBook(user.id, id), { status: 204 });
});
