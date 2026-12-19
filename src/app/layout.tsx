import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk, Literata } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";

import { ThemeProvider } from "@/components/preferences/theme-provider";

import "./globals.css";

// Self-hosted by next/font at build time: no font request leaves the app, so
// the PWA keeps its typography offline. See "Dirección visual" in the README.
const hanken = Hanken_Grotesk({
  variable: "--font-hanken",
  subsets: ["latin"],
});

const literata = Literata({
  variable: "--font-literata",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
});

// Every page is rendered in the visitor's language, read from a cookie or the
// Accept-Language header, and so is `<html lang>`, which can't sit inside
// <Suspense>. There is no language-independent static shell to prerender, so
// the app renders per request.
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return { title: "Rice Reads", description: t("description") };
}

export const viewport: Viewport = {
  viewportFit: "cover",
  // Matches --background in globals.css.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f8f8" },
    { media: "(prefers-color-scheme: dark)", color: "#0a2230" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();

  return (
    <html
      lang={locale}
      // next-themes sets the `dark` class before hydration.
      suppressHydrationWarning
      className={`${hanken.variable} ${literata.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <ThemeProvider>
          <NextIntlClientProvider>{children}</NextIntlClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
