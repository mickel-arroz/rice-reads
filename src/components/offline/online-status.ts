"use client";

import { onlineManager } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void): () => void {
  // TanStack Query assumes it starts online and then follows the window's
  // `online`/`offline` events; a page opened without a connection must start
  // offline, or it would show edits it can't save.
  onlineManager.setOnline(navigator.onLine);
  return onlineManager.subscribe(onChange);
}

/**
 * Whether the browser has a connection, as TanStack Query sees it (the same
 * signal that pauses queries and refetches on reconnect). Always `true` on the
 * server and during hydration.
 */
export function useIsOnline(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => onlineManager.isOnline(),
    () => true,
  );
}
