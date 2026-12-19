import "server-only";

import { getRuntime } from "@/server/runtime";

/** What the rest of the app knows about the signed-in user. */
export type SessionUser = { id: string; name: string; email: string };

/**
 * The user whose valid session cookie is in `headers`, or null. Route handlers
 * pass `request.headers`; pages pass `await headers()`.
 */
export async function getSessionUser(headers: Headers): Promise<SessionUser | null> {
  const { auth } = await getRuntime();
  const session = await auth.api.getSession({ headers });
  if (!session) return null;
  const { id, name, email } = session.user;
  return { id, name, email };
}
