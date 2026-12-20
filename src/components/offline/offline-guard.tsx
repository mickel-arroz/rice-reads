"use client";

import { cn } from "cn";
import Link from "next/link";
import type { ComponentProps } from "react";

import { useIsOnline } from "./online-status";

/** Id of the `OfflineNotice` text that explains why edits are disabled. */
export const OFFLINE_NOTICE_ID = "offline-notice";

/** What a guarded control spreads: disabled offline (or while busy), and why. */
export type GuardedProps = { disabled: boolean; "aria-describedby"?: string };

/**
 * `guard(busy)` gives the props of a control that changes data; `offline`
 * says whether the device is offline right now.
 */
export type OfflineGuard = ((busy?: boolean) => GuardedProps) & { offline: boolean };

/**
 * Offline the app is read-only (ADR 0005). Every control that changes data
 * (create, edit, delete, upload) spreads the guard's props:
 *
 * ```tsx
 * const guard = useOfflineGuard();
 * <Button {...guard(mutation.isPending)}>…</Button>
 * ```
 *
 * The control is disabled while offline or `busy`, and offline it is tied to
 * the shell's offline notice, so assistive technology says why it is unavailable.
 */
export function useOfflineGuard(): OfflineGuard {
  const offline = !useIsOnline();
  const guard = (busy = false): GuardedProps =>
    offline ? { disabled: true, "aria-describedby": OFFLINE_NOTICE_ID } : { disabled: busy };
  return Object.assign(guard, { offline });
}

/**
 * A link to a page that edits data (e.g. the new-book form): offline it stays
 * in place, looking and announcing itself as disabled, without a destination.
 */
export function RequiresConnectionLink({ className, href, children, ...props }: ComponentProps<typeof Link>) {
  const { offline } = useOfflineGuard();
  if (!offline) {
    return (
      <Link href={href} className={className} {...props}>
        {children}
      </Link>
    );
  }
  return (
    <a role="link" aria-disabled="true" aria-describedby={OFFLINE_NOTICE_ID} className={cn(className, "pointer-events-none opacity-50")}>
      {children}
    </a>
  );
}
