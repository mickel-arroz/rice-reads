import { SerwistProvider } from "@serwist/turbopack/react";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";

import { ThemeProvider } from "@/components/preferences/theme-provider";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Every page is rendered in the visitor's language, read from a cookie or the
// Accept-Language header, and so is `<html lang>`, which can't sit inside
// <Suspense>. There is no language-independent static shell to prerender, so
// the app renders per request.
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return {
    title: "Rice Reads",
    description: t("description"),
    // Opened from the home screen, iOS shows it without browser chrome.
    appleWebApp: { capable: true, title: "Rice Reads", statusBarStyle: "default" },
  };
}

export const viewport: Viewport = {
  viewportFit: "cover",
  // Matches --background in globals.css.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8fdfd" },
    { media: "(prefers-color-scheme: dark)", color: "#051115" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();

  return (
    <html
      lang={locale}
      // next-themes sets the `dark` class before hydration.
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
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
            <NextIntlClientProvider>{children}</NextIntlClientProvider>
          </ThemeProvider>
        </SerwistProvider>
      </body>
    </html>
  );
}
