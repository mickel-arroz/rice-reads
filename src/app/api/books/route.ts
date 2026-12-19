import { readJsonBody } from "@/app/api/_lib/json-body";
import { withUser } from "@/app/api/_lib/with-user";
import { orInvalidStatus } from "@/app/api/books/invalid-status";
import { getRuntime } from "@/server/runtime";
import { newBookSchema } from "@/shared/books";

/** The session user's books, newest first: `{ books: Book[] }`. */
export const GET = withUser(async (_request, user) => {
  const { library } = await getRuntime();
  return Response.json({ books: await library.listBooks(user.id) });
});

/**
 * Adds a book (`newBookSchema`) to the session user's library and returns it;
 * 400 `INVALID_STATUS` if its status breaks a rule.
 */
export const POST = withUser(async (request, user) => {
  const body = await readJsonBody(request, newBookSchema);
  if (!body.ok) return body.response;
  const { library } = await getRuntime();
  return orInvalidStatus(request, async () =>
    Response.json(await library.addBook(user.id, body.data), { status: 201 }),
  );
});
