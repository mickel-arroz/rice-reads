import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { OfflineNotice } from "@/components/offline/offline-notice";
import { Preferences } from "@/components/preferences/preferences";

import { BackToTop } from "./back-to-top";
import { FallingLeaves } from "./falling-leaves";
import type { LeavesMode } from "./leaves-cookie";
import { AboutLink, BottomNav, HeaderNav } from "./main-nav";
import { PageTurn } from "./page-turn";
import { Toaster } from "./toaster";

/** Three spines on a shelf, the middle one in gold: Rice Reads' mark. */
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

function Brand({ href }: { href: string }) {
  return (
    <Link
      href={href}
      className="flex min-h-11 shrink-0 items-center gap-2 rounded-lg font-heading text-xl font-semibold tracking-tight whitespace-nowrap transition-colors outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <BrandMark />
      Rice Reads
    </Link>
  );
}

/**
 * The frame of every page: a header with the brand, the main navigation and
 * the preferences; on small screens the navigation moves to a bar at the
 * bottom. Page content goes in `children`. The brand leads to the library
 * once signed in, as the landing is only for visitors.
 */
export function AppShell({
  signedIn,
  leaves,
  children,
}: {
  signedIn: boolean;
  leaves: LeavesMode;
  children: ReactNode;
}) {
  const t = useTranslations("Shell");

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <FallingLeaves initially={leaves} />
      <a
        href="#content"
        className="sr-only z-50 rounded-lg bg-primary px-4 py-3 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {t("skipToContent")}
      </a>

      <header className="sticky top-0 z-30 border-b bg-background/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-2 px-4 md:h-16 md:gap-3 md:px-8 lg:gap-6">
          <Brand href={signedIn ? "/library" : "/"} />
          <HeaderNav signedIn={signedIn} className="hidden h-full md:block" />
          {/* Below 360 px the buttons are narrower: at full width the last one wouldn't fit. */}
          <div className="ml-auto flex items-center md:gap-1 max-md:-mr-2 max-[359px]:[&_:is(a,button)]:w-9 max-[359px]:[&_:is(a,button)]:px-0">
            <AboutLink />
            <Preferences />
            {signedIn && <SignOutButton />}
          </div>
        </div>
      </header>

      <OfflineNotice />

      <main id="content" tabIndex={-1} className="flex flex-1 flex-col px-4 pt-6 pb-28 outline-none md:px-8 md:pt-10 md:pb-16">
        {children}
      </main>

      <PageTurn />
      <BackToTop />
      <BottomNav className="md:hidden" />
      <Toaster />
    </div>
  );
}
