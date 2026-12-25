import { createAuthClient } from "better-auth/react";

/** Better Auth's browser client, talking to the BFF at /api/auth on the same origin. */
export const authClient = createAuthClient();
