import { LOCALE_COOKIE, resolveLocale, type Locale } from "@/i18n/locale";
import en from "@/i18n/messages/en.json";
import es from "@/i18n/messages/es.json";
import type { ApiErrorCode } from "@/shared/api-errors";

// Both catalogs carry a message for every API error code (a missing one fails typecheck).
const catalogs = { es, en } satisfies Record<Locale, { ApiErrors: Record<ApiErrorCode, string> }>;

/**
 * The message catalog in the request's language: the `NEXT_LOCALE` cookie,
 * else `Accept-Language`, else Spanish (the same rule as the pages).
 */
export function requestMessages(request: Request): typeof es {
  return catalogs[requestLocale(request)];
}

/** The request's language: the `NEXT_LOCALE` cookie, else `Accept-Language`, else Spanish. */
export function requestLocale(request: Request): Locale {
  return resolveLocale({
    saved: readCookie(request.headers.get("cookie"), LOCALE_COOKIE),
    acceptLanguage: request.headers.get("accept-language"),
  });
}

function readCookie(cookieHeader: string | null, name: string): string | undefined {
  return cookieHeader
    ?.split(";")
    .map((pair) => pair.trim().split("="))
    .find(([key]) => key === name)?.[1];
}
