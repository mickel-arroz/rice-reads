"use client";

import { QueryClientContext } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useContext, useState } from "react";

import { clearOfflineData } from "@/components/offline/offline-data";
import { useOfflineGuard } from "@/components/offline/offline-guard";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

/**
 * Ends the session and returns to the landing. First it deletes what the
 * device kept to read offline, so the next person on it sees nothing.
 */
export function SignOutButton() {
  const t = useTranslations("Auth");
  const router = useRouter();
  const queryClient = useContext(QueryClientContext);
  const [pending, setPending] = useState(false);
  const { offline, offlineProps } = useOfflineGuard();

  async function signOut() {
    setPending(true);
    await clearOfflineData(queryClient);
    await authClient.signOut();
    router.replace("/");
    router.refresh();
  }

  return (
    <Button variant="outline" size="touch" onClick={signOut} disabled={pending || offline} {...offlineProps}>
      <LogOut aria-hidden />
      {t("signOut")}
    </Button>
  );
}
