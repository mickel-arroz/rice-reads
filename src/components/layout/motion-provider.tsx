"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

/**
 * Every `motion` animation follows the user's `prefers-reduced-motion`: with
 * it, nothing moves (opacity may still fade). CSS transitions follow the same
 * preference in globals.css.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
