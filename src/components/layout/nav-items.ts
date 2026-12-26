import { HandHeart, Library, LibraryBig, Sparkles, type LucideIcon } from "lucide-react";

import type messages from "@/i18n/messages/es.json";

export type NavItem = {
  href: string;
  /** Key under `Nav` in the message catalogs. */
  label: keyof (typeof messages)["Nav"];
  icon: LucideIcon;
  /**
   * Only in a wide header and once signed in: elsewhere it is reached from the
   * library's own page.
   */
  wideOnly?: boolean;
};

/**
 * The app's main destinations, in order. The header (desktop) and the bottom
 * bar (mobile) both render this list. "About" isn't one of them: it sits among
 * the header's quieter controls.
 */
export const navItems: readonly NavItem[] = [
  { href: "/library", label: "library", icon: Library },
  { href: "/library/collections", label: "collections", icon: LibraryBig, wideOnly: true },
  { href: "/library/loans", label: "loans", icon: HandHeart, wideOnly: true },
  { href: "/recommendations", label: "recommendations", icon: Sparkles },
];
