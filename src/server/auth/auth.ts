import "server-only";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

import type { Db } from "@/server/db/client";
import * as schema from "@/server/db/schema";

export type AuthConfig = {
  /** Signs session cookies. Better Auth refuses to run in production without it. */
  secret?: string;
  /** Public URL of the app. Inferred from each request when absent. */
  baseURL?: string;
  /** Google sign-in is offered only when its OAuth client is configured. */
  google?: { clientId: string; clientSecret: string };
};

export function authConfigFromEnv(env: NodeJS.ProcessEnv): AuthConfig {
  const { BETTER_AUTH_SECRET, BETTER_AUTH_URL, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = env;
  return {
    secret: BETTER_AUTH_SECRET || undefined,
    baseURL: BETTER_AUTH_URL || undefined,
    google:
      GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET
        ? { clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET }
        : undefined,
  };
}

/** Better Auth on the app's database: email and password, plus Google if configured. */
export function createAuth(db: Db, { secret, baseURL, google }: AuthConfig) {
  return betterAuth({
    secret,
    baseURL,
    database: drizzleAdapter(db, { provider: "pg", schema, usePlural: true }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      autoSignIn: true,
    },
    socialProviders: google ? { google: { ...google, prompt: "select_account" } } : {},
    telemetry: { enabled: false },
  });
}

export type Auth = ReturnType<typeof createAuth>;

/** Whether the login and sign-up pages offer Google. */
export function isGoogleSignInEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return authConfigFromEnv(env).google !== undefined;
}
