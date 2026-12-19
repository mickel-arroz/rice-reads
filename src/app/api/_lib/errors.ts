import { LOCALE_COOKIE, resolveLocale } from "@/i18n/locale";
import en from "@/i18n/messages/en.json";
import es from "@/i18n/messages/es.json";

const catalogs = { es, en };

/** Every error the BFF can answer with. Its message lives under `ApiErrors` in the catalogs. */
export type ApiErrorCode = keyof (typeof es)["ApiErrors"];

const statusByCode = {
  UNAUTHORIZED: 401,
} as const satisfies Record<ApiErrorCode, number>;

/** The body of every BFF error response. */
export type ApiErrorBody = { error: { code: ApiErrorCode; message: string } };

/**
 * The uniform error response: the HTTP status that matches `code`, and a body
 * with the stable `code` plus its message in the request's language (the
 * `NEXT_LOCALE` cookie, else `Accept-Language`). Clients branch on `code`.
 */
export function apiError(request: Request, code: ApiErrorCode): Response {
  const locale = resolveLocale({
    saved: readCookie(request.headers.get("cookie"), LOCALE_COOKIE),
    acceptLanguage: request.headers.get("accept-language"),
  });
  const body: ApiErrorBody = { error: { code, message: catalogs[locale].ApiErrors[code] } };
  return Response.json(body, { status: statusByCode[code] });
}

function readCookie(cookieHeader: string | null, name: string): string | undefined {
  return cookieHeader
    ?.split(";")
    .map((pair) => pair.trim().split("="))
    .find(([key]) => key === name)?.[1];
}
