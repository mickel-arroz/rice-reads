import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

import { navItems } from "./nav-items";
import { NavLink } from "./nav-link";

const linkBase =
  "flex min-h-11 items-center rounded-lg font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:text-primary";

/** Mobile: a bar fixed to the bottom of the screen, within thumb reach. */
export function BottomNav({ className }: { className?: string }) {
  const t = useTranslations();

  return (
    <nav
      aria-label={t("Shell.navigation")}
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur",
        className,
      )}
    >
      <ul className="flex">
        {navItems.map(({ href, label, icon: Icon }) => (
          <li key={href} className="flex-1">
            <NavLink
              href={href}
              className={cn(linkBase, "min-h-14 flex-col justify-center gap-0.5 text-xs")}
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
                "gap-3 px-3 hover:bg-sidebar-accent aria-[current=page]:bg-sidebar-accent",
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
