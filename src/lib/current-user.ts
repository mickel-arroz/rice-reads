import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { AFTER_SIGN_IN, LOGIN } from "@/components/auth/routes";
import { getSessionUser, type SessionUser } from "@/server/auth/session";

/** The session user of the current page request, or null. Read once per request. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> =>
  getSessionUser(await headers()),
);

/**
 * The signed-in user, or a redirect to the login. Every private page calls it
 * (not only the private layout: layouts don't re-render on client navigation).
 */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(LOGIN);
  return user;
}

/** Sends an already signed-in user away from the login and sign-up pages. */
export async function redirectIfSignedIn(): Promise<void> {
  if (await getCurrentUser()) redirect(AFTER_SIGN_IN);
}
