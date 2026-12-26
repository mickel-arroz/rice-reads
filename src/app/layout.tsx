import { SerwistProvider } from "@serwist/turbopack/react";
import type { Metadata, Viewport } from "next";
import { Instrument_Sans, Ysabeau_Office } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";

import { MotionProvider } from "@/components/layout/motion-provider";
import { ThemeProvider } from "@/components/preferences/theme-provider";
import { brandColors } from "@/lib/brand-colors";

import "./globals.css";

// Self-hosted by next/font at build time: no font request leaves the app, so
// the PWA keeps its typography offline. See "Dirección visual" in the README.
const instrumentSans = Instrument_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

// The "Office" cut of Ysabeau: the same letters with lining figures, for the
// numbers in the titles of a series.
const ysabeau = Ysabeau_Office({ variable: "--font-title", subsets: ["latin"], style: ["normal", "italic"] });

// Every page is rendered in the visitor's language, read from a cookie or the
// Accept-Language header, and so is `<html lang>`, which can't sit inside
// <Suspense>. There is no language-independent static shell to prerender, so
// the app renders per request.
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([getTranslations("Metadata"), getLocale()]);
  const share = { title: t("shareTitle"), description: t("description") };
  return {
    title: "Rice Reads",
    description: t("description"),
    // The card of a shared link. Its image is `opengraph-image.jpg`, next to this file.
    openGraph: { ...share, type: "website", siteName: "Rice Reads", locale: locale === "es" ? "es_ES" : "en_US" },
    twitter: { ...share, card: "summary_large_image" },
    // Opened from the home screen, iOS shows it without browser chrome.
    appleWebApp: { capable: true, title: "Rice Reads", statusBarStyle: "default" },
  };
}

export const viewport: Viewport = {
  viewportFit: "cover",
  // The page's ground (--background) in each theme.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: brandColors.paper },
    { media: "(prefers-color-scheme: dark)", color: brandColors.night },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();

  return (
    <html
      lang={locale}
      // next-themes sets the `dark` class before hydration.
      suppressHydrationWarning
      className={`${instrumentSans.variable} ${ysabeau.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        {/*
          Registers the service worker (offline reading, ADR 0005) in production
          builds only: in development it would serve stale code. It doesn't
          reload on reconnect: TanStack Query refetches what is on screen.
        */}
        <SerwistProvider
          swUrl="/serwist/sw.js"
          disable={process.env.NODE_ENV !== "production"}
          reloadOnOnline={false}
        >
          <ThemeProvider>
            <NextIntlClientProvider>
              <MotionProvider>{children}</MotionProvider>
            </NextIntlClientProvider>
          </ThemeProvider>
        </SerwistProvider>
      </body>
    </html>
  );
}
