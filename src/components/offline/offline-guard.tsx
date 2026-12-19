"use client";

import { cn } from "cn";
import Link from "next/link";
import type { ComponentProps } from "react";

import { useIsOnline } from "./online-status";

/** Id of the `OfflineNotice` text that explains why edits are disabled. */
export const OFFLINE_NOTICE_ID = "offline-notice";

/**
 * Offline the app is read-only (ADR 0005). Every control that changes data
 * (create, edit, delete, upload) uses this guard:
 *
 * ```tsx
 * const { offline, offlineProps } = useOfflineGuard();
 * <Button disabled={offline || mutation.isPending} {...offlineProps}>…</Button>
 * ```
 *
 * `offlineProps` ties the disabled control to the shell's offline notice, so
 * assistive technology says why it is unavailable.
 */
export function useOfflineGuard(): {
  offline: boolean;
  offlineProps: { "aria-describedby"?: string };
} {
  const offline = !useIsOnline();
  return { offline, offlineProps: offline ? { "aria-describedby": OFFLINE_NOTICE_ID } : {} };
}

/**
 * A link to a page that edits data (e.g. the new-book form): offline it stays
 * in place, looking and announcing itself as disabled, without a destination.
 */
export function RequiresConnectionLink({ className, href, children, ...props }: ComponentProps<typeof Link>) {
  const { offline, offlineProps } = useOfflineGuard();
  if (!offline) {
    return (
      <Link href={href} className={className} {...props}>
        {children}
      </Link>
    );
  }
  return (
    <a role="link" aria-disabled="true" {...offlineProps} className={cn(className, "pointer-events-none opacity-50")}>
      {children}
    </a>
  );
}
