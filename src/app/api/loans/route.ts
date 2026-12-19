import { withUser } from "@/app/api/_lib/with-user";
import { getRuntime } from "@/server/runtime";

/** The session user's lent books, the longest out first: `{ books: Book[] }`. */
export const GET = withUser(async (_request, user) => {
  const { library } = await getRuntime();
  return Response.json({ books: await library.listLoans(user.id) });
});
