"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ReactNode } from "react";

import { ThemeColor } from "./theme-color";

/**
 * Light/dark mode via a `dark` class on <html>. The first visit follows the
 * system; the user's choice is then kept in localStorage.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <ThemeColor />
      {children}
    </NextThemesProvider>
  );
}
