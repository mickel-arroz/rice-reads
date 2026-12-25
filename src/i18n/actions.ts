"use server";

import { cookies } from "next/headers";

import { isLocale, LOCALE_COOKIE } from "./locale";

const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365;

/** Remembers the language the user picked; it wins over the browser's from now on. */
export async function setLocale(locale: string) {
  if (!isLocale(locale)) throw new Error(`Unsupported locale: ${locale}`);

  (await cookies()).set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: ONE_YEAR_IN_SECONDS,
    sameSite: "lax",
  });
}
