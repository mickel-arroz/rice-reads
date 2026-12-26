import { Library, Sparkles, type LucideIcon } from "lucide-react";

import type messages from "@/i18n/messages/es.json";

export type NavItem = {
  href: string;
  /** Key under `Nav` in the message catalogs. */
  label: keyof (typeof messages)["Nav"];
  icon: LucideIcon;
};

/**
 * The app's main destinations, in order. The header (desktop) and the bottom
 * bar (mobile) both render this list. "About" isn't one of them: it sits among
 * the header's quieter controls.
 */
export const navItems: readonly NavItem[] = [
  { href: "/library", label: "library", icon: Library },
  { href: "/recommendations", label: "recommendations", icon: Sparkles },
];
