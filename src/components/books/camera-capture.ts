import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * Whether a file field with `capture` opens the camera here: only phones and
 * tablets do. A computer ignores it and opens the same window as for any
 * file, even with a touch screen, so what counts is the system.
 */
export function opensCamera({ userAgent, maxTouchPoints }: Pick<Navigator, "userAgent" | "maxTouchPoints">): boolean {
  // An iPad says it is a Mac, but no Mac has a touch screen.
  return /Android|iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
}

/** `opensCamera` in this browser; no while the server's page hydrates. */
export function useOpensCamera(): boolean {
  return useSyncExternalStore(subscribe, () => opensCamera(navigator), () => false);
}
