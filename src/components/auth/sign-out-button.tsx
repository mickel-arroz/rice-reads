"use client";

import { QueryClientContext } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useContext, useState } from "react";
import { toast } from "sonner";

import { clearOfflineData } from "@/components/offline/offline-data";
import { useOfflineGuard } from "@/components/offline/offline-guard";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

/**
 * Ends the session and returns to the landing. Only once the server has
 * ended it does it delete what the device kept to read offline, so the next
 * person on it sees nothing; if signing out fails, nothing is lost and the
 * user can try again.
 */
export function SignOutButton() {
  const t = useTranslations("Auth");
  const router = useRouter();
  const queryClient = useContext(QueryClientContext);
  const [pending, setPending] = useState(false);
  const guard = useOfflineGuard();

  async function signOut() {
    setPending(true);
    try {
      const { error } = await authClient.signOut();
      if (error) throw error;
    } catch {
      toast.error(t("signOutError"));
      setPending(false);
      return;
    }
    // Signed out: even if wiping fails, another user never sees this cache (its buster is the user id).
    await clearOfflineData(queryClient).catch((error: unknown) => console.error("[sign-out]", error));
    router.replace("/");
    router.refresh();
  }

  return (
    <Button variant="outline" size="touch" onClick={signOut} {...guard(pending)}>
      <LogOut aria-hidden />
      {t("signOut")}
    </Button>
  );
}
