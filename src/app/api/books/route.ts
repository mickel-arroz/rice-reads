import { apiError } from "@/app/api/_lib/errors";
import { readJsonBody } from "@/app/api/_lib/json-body";
import { outcomeResponse } from "@/app/api/_lib/respond";
import { withUser } from "@/app/api/_lib/with-user";
import { getRuntime } from "@/server/runtime";
import { parseBookFilters } from "@/shared/book-filters";
import { bookPageRequestSchema, newBookSchema } from "@/shared/books";

/**
 * The session user's books that match the filters in the query string
 * (`book-filters.ts`), newest first unless `sort` says otherwise: a
 * `BookPage`. With `limit`, only that many, and `cursor` (the previous
 * answer's `nextCursor`) asks for the ones that follow; without it, all of
 * them. 400 `INVALID_INPUT` if a filter, the limit or the cursor is invalid.
 */
export const GET = withUser(async (request, user) => {
  const { searchParams } = new URL(request.url);
  const filters = parseBookFilters(searchParams);
  const page = bookPageRequestSchema.safeParse({
    limit: searchParams.get("limit") ?? undefined,
    cursor: searchParams.get("cursor") ?? undefined,
  });
  if (!filters || !page.success) return apiError(request, "INVALID_INPUT");
  const { library } = await getRuntime();
  return outcomeResponse(request, await library.listBookPage(user.id, filters, page.data));
});

/**
 * Adds a book (`newBookSchema`) to the session user's library and returns it
 * with 201; 400 `INVALID_STATUS` if its status breaks a rule.
 */
export const POST = withUser(async (request, user) => {
  const body = await readJsonBody(request, newBookSchema);
  if (!body.ok) return body.response;
  const { library } = await getRuntime();
  return outcomeResponse(request, await library.addBook(user.id, body.data), { status: 201 });
});
