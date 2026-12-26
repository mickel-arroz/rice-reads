import { withUser } from "@/app/api/_lib/with-user";
import { getRuntime } from "@/server/runtime";

/** The distinct authors of the session user's whole library, alphabetically: `{ authors: string[] }`. */
export const GET = withUser(async (_request, user) => {
  const { library } = await getRuntime();
  return Response.json({ authors: await library.listAuthors(user.id) });
});
