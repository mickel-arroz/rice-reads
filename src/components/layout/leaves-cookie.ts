/** What the falling leaves do; "falling" unless the user picks another. */
export const leavesModes = ["falling", "still", "hidden"] as const;
export type LeavesMode = (typeof leavesModes)[number];

/** Kept in a cookie, not in localStorage: the server already draws the page with or without them. */
export const LEAVES_COOKIE = "LEAVES";

export function leavesMode(saved: string | undefined): LeavesMode {
  return leavesModes.find((mode) => mode === saved) ?? "falling";
}
