"use client";

import { useTheme } from "next-themes";

import { useHydrated } from "@/components/query/use-hydrated";
import { brandColors } from "@/lib/brand-colors";

/**
 * The colour of the browser's own bar: the page's ground (--background) in the
 * theme on screen. Until the browser knows which one that is, the system's.
 */
export function ThemeColor() {
  const { resolvedTheme } = useTheme();
  const hydrated = useHydrated();
  if (hydrated && resolvedTheme) {
    return <meta name="theme-color" content={resolvedTheme === "dark" ? brandColors.night : brandColors.paper} />;
  }
  return (
    <>
      <meta name="theme-color" media="(prefers-color-scheme: light)" content={brandColors.paper} />
      <meta name="theme-color" media="(prefers-color-scheme: dark)" content={brandColors.night} />
    </>
  );
}
