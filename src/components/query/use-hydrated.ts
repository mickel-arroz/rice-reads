import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * False on the server and while the page hydrates, true right after. The saved
 * query cache can be restored before a page has hydrated: what comes from it
 * must wait, or it wouldn't match the server's HTML.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
