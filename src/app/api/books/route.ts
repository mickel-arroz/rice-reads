import { apiError } from "@/app/api/_lib/errors";
import { readJsonBody } from "@/app/api/_lib/json-body";
import { withUser } from "@/app/api/_lib/with-user";
import { orInvalidStatus } from "@/app/api/books/invalid-status";
import { getRuntime } from "@/server/runtime";
import { parseBookFilters } from "@/shared/book-filters";
import { newBookSchema } from "@/shared/books";

/**
 * The session user's books that match the filters in the query string
 * (`book-filters.ts`), newest first unless `sort` says otherwise:
 * `{ books: Book[] }`. 400 `INVALID_INPUT` if a filter is invalid.
 */
export const GET = withUser(async (request, user) => {
  const filters = parseBookFilters(new URL(request.url).searchParams);
  if (!filters) return apiError(request, "INVALID_INPUT");
  const { library } = await getRuntime();
  return Response.json({ books: await library.listBooks(user.id, filters) });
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
