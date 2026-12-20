import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

import { navItems } from "./nav-items";
import { NavLink } from "./nav-link";

/**
 * The current destination is marked like a page in a book: with a ribbon
 * bookmark (a notched cyan tab) besides the colour change.
 */
const linkBase =
  "relative flex min-h-11 items-center font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:text-primary before:absolute before:bg-primary before:opacity-0 before:transition-opacity aria-[current=page]:before:opacity-100";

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
              className={cn(
                linkBase,
                "min-h-16 flex-col justify-center gap-1 rounded-none text-xs",
                // Ribbon hanging from the bar's top edge.
                "before:top-0 before:left-1/2 before:h-2.5 before:w-4 before:-translate-x-1/2 before:[clip-path:polygon(0_0,100%_0,100%_100%,50%_65%,0_100%)]",
              )}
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

/** Desktop: a vertical list filling the sidebar. */
export function SideNav({ className }: { className?: string }) {
  const t = useTranslations();

  return (
    <nav aria-label={t("Shell.navigation")} className={className}>
      <ul className="flex flex-col gap-1">
        {navItems.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <NavLink
              href={href}
              className={cn(
                linkBase,
                "gap-3 rounded-lg px-3 hover:bg-sidebar-accent/60 aria-[current=page]:bg-sidebar-accent aria-[current=page]:text-sidebar-accent-foreground",
                // Ribbon along the left edge of the current item.
                "before:inset-y-2 before:left-0 before:w-1 before:rounded-r-full",
              )}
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
