import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { OfflineNotice } from "@/components/offline/offline-notice";
import { Preferences } from "@/components/preferences/preferences";

import { BottomNav, SideNav } from "./main-nav";
import { Toaster } from "./toaster";

/** Three spines on a shelf, the middle one in cyanotype: Rice Reads' mark. */
function BrandMark() {
  return (
    <svg viewBox="0 0 28 28" aria-hidden className="size-7 shrink-0">
      <rect x="4" y="7" width="5" height="16" rx="1" className="fill-foreground/70" />
      <rect x="10.5" y="4" width="6" height="19" rx="1" className="fill-primary" />
      <rect x="18" y="9" width="5" height="14" rx="1" transform="rotate(9 20.5 23)" className="fill-accent-foreground" />
      <rect x="2" y="23.5" width="24" height="2" rx="1" className="fill-shelf" />
    </svg>
  );
}

function Brand() {
  return (
    <Link
      href="/"
      className="flex min-h-11 items-center gap-2 rounded-lg font-heading text-xl font-semibold tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <BrandMark />
      Rice Reads
    </Link>
  );
}

/**
 * Mobile-first frame of every page: header and bottom navigation on small
 * screens, a sidebar from `md` up. Page content goes in `children`.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const t = useTranslations("Shell");

  return (
    <div className="flex min-h-dvh">
      <a
        href="#content"
        className="sr-only z-50 rounded-lg bg-primary px-4 py-3 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {t("skipToContent")}
      </a>

      {/*
        The sidebar's ground runs the full height of the page (however long it
        is); only its contents stay in view while the page scrolls.
      */}
      <aside className="hidden w-64 shrink-0 border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:block">
        <div className="sticky top-0 flex h-dvh flex-col gap-8 overflow-y-auto px-4 py-6">
          <div className="px-2">
            <Brand />
          </div>
          <SideNav className="flex-1" />
          <Preferences className="border-t border-sidebar-border pt-4" />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b bg-background/90 px-4 pt-[env(safe-area-inset-top)] backdrop-blur-md md:hidden">
          <Brand />
          <Preferences />
        </header>

        <OfflineNotice />

        <main id="content" className="flex flex-1 flex-col px-4 pt-6 pb-28 md:px-10 md:pt-10 md:pb-12">
          {children}
        </main>
      </div>

      <BottomNav className="md:hidden" />
      <Toaster />
    </div>
  );
}
