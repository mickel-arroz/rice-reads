import { AuthForm } from "@/components/auth/auth-form";
import { titled } from "@/i18n/page-title";
import { redirectIfSignedIn } from "@/lib/current-user";
import { isGoogleSignInEnabled } from "@/server/auth/auth";

// Reads the session before rendering (to redirect), so it blocks on the server
// instead of streaming from an instant shell.
export const instant = false;

export const generateMetadata = titled("Auth.loginTitle");

export default async function LoginPage() {
  await redirectIfSignedIn();
  return <AuthForm mode="login" googleEnabled={isGoogleSignInEnabled()} />;
}
