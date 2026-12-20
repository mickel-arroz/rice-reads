"use client";

import { onlineManager } from "@tanstack/react-query";
import { cn } from "cn";
import { CloudOff, RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { OFFLINE_NOTICE_ID } from "./offline-guard";
import { useIsOnline } from "./online-status";

/** How long "back online" stays up after the connection returns. */
const BACK_ONLINE_MS = 3_500;

/**
 * The shell's connection band. Offline it says the app is read-only (and is
 * the description of every control `useOfflineGuard` disables); when the
 * connection returns it says so briefly while the data refreshes, then goes.
 * Online it renders an empty live region, so the changes are announced.
 */
export function OfflineNotice() {
  const t = useTranslations("Offline");
  const online = useIsOnline();
  const [backOnline, setBackOnline] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = onlineManager.subscribe((isOnline) => {
      clearTimeout(timer);
      setBackOnline(isOnline);
      if (isOnline) timer = setTimeout(() => setBackOnline(false), BACK_ONLINE_MS);
    });
    return () => {
      unsubscribe();
      clearTimeout(timer);
    };
  }, []);

  const visible = !online || backOnline;

  return (
    <div role="status" className={cn(!visible && "contents")}>
      {!online ? (
        <div
          id={OFFLINE_NOTICE_ID}
          className="flex items-start gap-3 bg-foreground px-4 py-3 text-background motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-1 md:items-center md:px-8"
        >
          <CloudOff aria-hidden className="mt-0.5 size-5 shrink-0 md:mt-0" />
          <p className="text-sm leading-snug">
            <strong className="font-semibold">{t("title")}.</strong>{" "}
            <span className="opacity-80">{t("notice")}</span>
          </p>
        </div>
      ) : backOnline ? (
        <div className="flex items-center gap-3 bg-primary px-4 py-3 text-primary-foreground motion-safe:animate-in motion-safe:fade-in md:px-8">
          <RefreshCw aria-hidden className="size-5 shrink-0 motion-safe:animate-spin" />
          <p className="text-sm leading-snug font-medium">{t("backOnline")}</p>
        </div>
      ) : null}
    </div>
  );
}
