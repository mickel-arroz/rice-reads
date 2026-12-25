import { getRuntime } from "@/server/runtime";

// Better Auth's endpoints: sign-up, sign-in, sign-out, session and the Google
// OAuth flow, all under /api/auth/*.
async function handler(request: Request): Promise<Response> {
  const { auth } = await getRuntime();
  return auth.handler(request);
}

export { handler as GET, handler as POST };
