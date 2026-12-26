"use client";

import { useSyncExternalStore } from "react";

import { LEAVES_COOKIE, leavesMode, type LeavesMode } from "./leaves-cookie";

const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365;
const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

const savedMode = () =>
  leavesMode(document.cookie.split("; ").find((cookie) => cookie.startsWith(`${LEAVES_COOKIE}=`))?.split("=")[1]);

/** Remembers on this device what the leaves do. */
export function setLeavesMode(mode: LeavesMode) {
  document.cookie = `${LEAVES_COOKIE}=${mode}; path=/; samesite=lax; max-age=${ONE_YEAR_IN_SECONDS}`;
  listeners.forEach((notify) => notify());
}

/** What the leaves do now; `initially` is what the server read from the cookie. */
export function useLeavesMode(initially: LeavesMode = "falling"): LeavesMode {
  return useSyncExternalStore(subscribe, savedMode, () => initially);
}
