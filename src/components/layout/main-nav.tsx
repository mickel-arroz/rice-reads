import { Info } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

import { navItems } from "./nav-items";
import { NavLink } from "./nav-link";

/**
 * The current destination is marked like a page in a book: with a ribbon
 * bookmark (a notched cyan tab) hanging from the bar's top edge, besides the
 * colour change.
 */
const linkBase =
  "relative flex items-center font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:text-primary before:absolute before:top-0 before:left-1/2 before:w-4 before:-translate-x-1/2 before:bg-primary before:opacity-0 before:transition-opacity before:[clip-path:polygon(0_0,100%_0,100%_100%,50%_65%,0_100%)] aria-[current=page]:before:opacity-100";

/** Mobile: a bar fixed to the bottom of the screen, within thumb reach. */
export function BottomNav({ className }: { className?: string }) {
  const t = useTranslations();

  return (
    <nav
      aria-label={t("Shell.navigation")}
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 border-t bg-background/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-md",
        className,
      )}
    >
      <ul className="flex">
        {navItems.map(({ href, label, icon: Icon }) => (
          <li key={href} className="flex-1">
            <NavLink
              href={href}
              className={cn(linkBase, "min-h-16 flex-col justify-center gap-1 text-xs before:h-2.5")}
            >
              <Icon aria-hidden className="size-5" />
              {t(`Nav.${label}`)}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Desktop: the destinations in the header, as tall as it, so the ribbon hangs from the top of the page. */
export function HeaderNav({ className }: { className?: string }) {
  const t = useTranslations();

  return (
    <nav aria-label={t("Shell.navigation")} className={className}>
      <ul className="flex h-full gap-1">
        {navItems.map(({ href, label }) => (
          <li key={href} className="h-full">
            <NavLink href={href} className={cn(linkBase, "h-full rounded-lg px-4 before:h-3.5")}>
              {t(`Nav.${label}`)}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** "About", quieter than the destinations: small and muted, only an icon on a phone. */
export function AboutLink() {
  const t = useTranslations("Nav");
  return (
    <NavLink
      href="/about"
      className="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:text-primary md:px-3"
    >
      <Info aria-hidden className="size-5 md:hidden" />
      <span className="max-md:sr-only">{t("about")}</span>
    </NavLink>
  );
}
