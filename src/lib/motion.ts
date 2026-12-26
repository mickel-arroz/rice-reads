/** The app's ease (`--ease-page` in globals.css) for the animations started from code: quick to start, settling slowly. */
export const easePage = "cubic-bezier(0.22, 1, 0.36, 1)";

/** Whether things may move: not for whoever asks for less motion, nor where the browser can't. */
export function canMove(): boolean {
  return (
    typeof window.matchMedia === "function" &&
    typeof Element.prototype.animate === "function" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
