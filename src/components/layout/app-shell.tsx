import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { OfflineNotice } from "@/components/offline/offline-notice";
import { Preferences } from "@/components/preferences/preferences";

import { BottomNav, SideNav } from "./main-nav";

function Brand() {
  return (
    <Link
      href="/"
      className="flex min-h-11 items-center font-heading text-lg font-semibold tracking-tight text-primary"
    >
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

      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-6 border-r bg-sidebar p-4 text-sidebar-foreground md:flex">
        <Brand />
        <SideNav className="flex-1" />
        <Preferences />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b bg-background/95 px-4 backdrop-blur md:hidden">
          <Brand />
          <Preferences />
        </header>

        <OfflineNotice />

        <main id="content" className="flex flex-1 flex-col px-4 pt-4 pb-24 md:px-8 md:pb-8">
          {children}
        </main>
      </div>

      <BottomNav className="md:hidden" />
    </div>
  );
}
