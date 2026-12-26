import { Info } from "lucide-react";
import { useTranslations } from "next-intl";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { navItems } from "./nav-items";
import { NavLink } from "./nav-link";

/**
 * The current destination is marked like a page in a book: with a ribbon
 * bookmark (a notched gilt tab) hanging from the bar's top edge, besides the
 * colour change.
 */
const linkBase =
  "relative flex items-center font-medium text-muted-foreground transition-colors outline-none hover:text-foreground hover:before:scale-y-100 hover:before:opacity-45 focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:text-primary before:absolute before:top-0 before:left-1/2 before:w-4 before:-translate-x-1/2 before:bg-gilt before:origin-top before:scale-y-0 before:opacity-0 before:transition-[opacity,scale] before:duration-300 before:ease-page before:[clip-path:polygon(0_0,100%_0,100%_100%,50%_65%,0_100%)] aria-[current=page]:before:scale-y-100 aria-[current=page]:before:opacity-100 aria-[current=page]:hover:before:opacity-100";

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
        {navItems.filter((item) => !item.wideOnly).map(({ href, label, icon: Icon }) => (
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
export function HeaderNav({ signedIn, className }: { signedIn: boolean; className?: string }) {
  const t = useTranslations();
  const items = navItems.filter((item) => signedIn || !item.wideOnly);

  return (
    <nav aria-label={t("Shell.navigation")} className={className}>
      <ul className="flex h-full gap-1">
        {items.map(({ href, label, wideOnly }) => (
          <li key={href} className={cn("h-full", wideOnly && "max-lg:hidden")}>
            <NavLink
              href={href}
              siblings={items.map((item) => item.href)}
              className={cn(linkBase, "h-full rounded-lg px-3 before:h-3.5 lg:px-4")}
            >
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
      className={buttonVariants({
        variant: "ghost",
        size: "touch",
        className: "px-3 text-sm font-normal text-muted-foreground aria-[current=page]:text-primary",
      })}
    >
      <Info aria-hidden className="size-5 md:hidden" />
      <span className="max-md:sr-only">{t("about")}</span>
    </NavLink>
  );
}
