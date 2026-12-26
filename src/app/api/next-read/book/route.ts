import { outcomeResponse } from "@/app/api/_lib/respond";
import { withUser } from "@/app/api/_lib/with-user";
import { getRuntime } from "@/server/runtime";

/**
 * Adds the suggested next read to the library, as wanted, and returns the
 * book (201). It is the stored suggestion: the client sends nothing. 404 if
 * there is none.
 */
export const POST = withUser(async (request, user) => {
  const { nextReads } = await getRuntime();
  return outcomeResponse(request, await nextReads.addSuggestion(user.id), { status: 201 });
});
