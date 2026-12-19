"use client";

import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

/** Starts Google's OAuth flow; Better Auth creates the account on first use. */
export function GoogleSignInButton({ callbackURL }: { callbackURL: string }) {
  const t = useTranslations("Auth");

  return (
    <Button
      type="button"
      variant="outline"
      size="touch"
      onClick={() => authClient.signIn.social({ provider: "google", callbackURL })}
    >
      {t("google")}
    </Button>
  );
}
