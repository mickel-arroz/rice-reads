import { apiError } from "@/app/api/_lib/errors";
import { withUser } from "@/app/api/_lib/with-user";
import { getRuntime } from "@/server/runtime";

type Context = RouteContext<"/api/collections/[id]/books/[bookId]">;

/**
 * Puts one of the user's books in one of their collections (idempotent) and
 * returns the collection; 404 if either isn't theirs.
 */
export const PUT = withUser<Context>(async (request, user, { params }) => {
  const { id, bookId } = await params;
  const { collections } = await getRuntime();
  const collection = await collections.addBook(user.id, id, bookId);
  return collection ? Response.json(collection) : apiError(request, "NOT_FOUND");
});

/** Takes a book out of a collection (the book stays) and returns the collection; 404 if either isn't the user's. */
export const DELETE = withUser<Context>(async (request, user, { params }) => {
  const { id, bookId } = await params;
  const { collections } = await getRuntime();
  const collection = await collections.removeBook(user.id, id, bookId);
  return collection ? Response.json(collection) : apiError(request, "NOT_FOUND");
});
