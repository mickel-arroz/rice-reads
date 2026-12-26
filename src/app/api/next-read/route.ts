import { requestLocale } from "@/app/api/_lib/messages";
import { withUser } from "@/app/api/_lib/with-user";
import { getRuntime } from "@/server/runtime";
import type { NextReadResponse } from "@/shared/recommendations";

/** What the session user could read next, as last chosen: `{ nextRead }`. Never asks the AI. */
export const GET = withUser(async (_request, user) => {
  const { nextReads } = await getRuntime();
  return Response.json({ nextRead: await nextReads.current(user.id) } satisfies NextReadResponse);
});

/**
 * Has the AI choose, in the request's language, if a book was marked as read
 * since the last time (or the last try failed); otherwise it is just a GET.
 * An AI that fails is a `failed` next read, not an error.
 */
export const POST = withUser(async (request, user) => {
  const { nextReads } = await getRuntime();
  return Response.json({
    nextRead: await nextReads.choose(user.id, requestLocale(request)),
  } satisfies NextReadResponse);
});
