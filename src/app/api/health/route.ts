import { checkHealth } from "@/server/health";

// Reading the clock inside checkHealth keeps this handler out of the build-time
// prerender (Cache Components), so every request gets a live answer.
export function GET(): Response {
  return Response.json(checkHealth());
}
