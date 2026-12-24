"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

/**
 * The app's ease (`--ease-page` in globals.css): quick to start, settling
 * slowly, like a book set down.
 */
export const settle = [0.22, 1, 0.36, 1] as const;

/**
 * Every `motion` animation follows the user's `prefers-reduced-motion`: with
 * it, nothing moves (opacity may still fade). CSS transitions follow the same
 * preference in globals.css.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
