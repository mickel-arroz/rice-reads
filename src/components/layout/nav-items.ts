import { House, Info, Library, Sparkles, type LucideIcon } from "lucide-react";

import type messages from "@/i18n/messages/es.json";

export type NavItem = {
  href: string;
  /** Key under `Nav` in the message catalogs. */
  label: keyof (typeof messages)["Nav"];
  icon: LucideIcon;
};

/**
 * The app's main destinations, in order. The bottom bar (mobile) and the
 * sidebar (desktop) both render this list. Keep it short: the bottom bar has
 * room for about five items at 360 px.
 */
export const navItems: readonly NavItem[] = [
  { href: "/", label: "home", icon: House },
  { href: "/library", label: "library", icon: Library },
  { href: "/recommendations", label: "recommendations", icon: Sparkles },
  { href: "/about", label: "about", icon: Info },
];
