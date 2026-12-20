import { getSessionUser, type SessionUser } from "@/server/auth/session";

import { apiError } from "./errors";

/**
 * Wraps a private route handler: answers 401 when the request has no valid
 * session, and otherwise calls `handler` with the session user. Dynamic routes
 * type the context, e.g. `withUser<RouteContext<"/api/books/[id]">>(...)`.
 */
export function withUser<Context = unknown>(
  handler: (request: Request, user: SessionUser, context: Context) => Promise<Response>,
) {
  return async (request: Request, context: Context): Promise<Response> => {
    const user = await getSessionUser(request.headers);
    if (!user) return apiError(request, "UNAUTHORIZED");
    return handler(request, user, context);
  };
}
