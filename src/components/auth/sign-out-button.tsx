"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { clearOfflineData } from "@/components/offline/offline-data";
import { useOfflineGuard } from "@/components/offline/offline-guard";
import { getActiveQueryClient } from "@/components/query/query-provider";
import { useConfirm } from "@/components/query/use-confirm";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

/**
 * An icon in the header that ends the session and returns to the landing. Only once the server has
 * ended it does it delete what the device kept to read offline, so the next
 * person on it sees nothing; if signing out fails, nothing is lost and the
 * user can try again.
 */
export function SignOutButton() {
  const t = useTranslations("Auth");
  const router = useRouter();
  const confirm = useConfirm();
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
    await clearOfflineData(getActiveQueryClient()).catch((error: unknown) => console.error("[sign-out]", error));
    confirm({ key: "signedOut" });
    router.replace("/");
    router.refresh();
  }

  return (
    <Button variant="ghost" size="icon-touch" aria-label={t("signOut")} title={t("signOut")} onClick={signOut} {...guard(pending)}>
      <LogOut aria-hidden />
    </Button>
  );
}
