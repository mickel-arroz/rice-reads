import { AuthForm } from "@/components/auth/auth-form";
import { redirectIfSignedIn } from "@/lib/current-user";
import { isGoogleSignInEnabled } from "@/server/auth/auth";

// Reads the session before rendering (to redirect), so it blocks on the server
// instead of streaming from an instant shell.
export const instant = false;

export default async function RegisterPage() {
  await redirectIfSignedIn();
  return <AuthForm mode="register" googleEnabled={isGoogleSignInEnabled()} />;
}
