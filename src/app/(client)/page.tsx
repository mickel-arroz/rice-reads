import { Landing } from "@/components/layout/landing";
import { redirectIfSignedIn } from "@/lib/current-user";

// Reads the session before rendering (to redirect), so it blocks on the server
// instead of streaming from an instant shell.
export const instant = false;

/** The landing, only for visitors: a signed-in user goes straight to their library. */
export default async function Home() {
  await redirectIfSignedIn();
  return <Landing />;
}
