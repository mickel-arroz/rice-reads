// Supported interface languages and how the active one is chosen. Pure and
// framework-free so it can be unit tested and reused by the request config.

export const locales = ["es", "en"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "es";

/** Cookie holding the language the user picked with the language switcher. */
export const LOCALE_COOKIE = "NEXT_LOCALE";

export function isLocale(value: unknown): value is Locale {
  return (locales as readonly unknown[]).includes(value);
}

/**
 * The language to render: the one the user picked if any, otherwise the
 * browser's preferred supported language (from `Accept-Language`), otherwise
 * Spanish.
 */
export function resolveLocale({
  saved,
  acceptLanguage,
}: {
  saved?: string | null;
  acceptLanguage?: string | null;
}): Locale {
  if (isLocale(saved)) return saved;
  return preferredBrowserLocale(acceptLanguage ?? "") ?? defaultLocale;
}

function preferredBrowserLocale(acceptLanguage: string): Locale | undefined {
  const ranked = acceptLanguage
    .split(",")
    .map((entry, index) => {
      const [tag, ...params] = entry.trim().split(";");
      const q = params.find((p) => p.trim().startsWith("q="));
      const quality = q ? Number(q.trim().slice(2)) : 1;
      return { base: tag.split("-")[0].toLowerCase(), quality, index };
    })
    .filter(({ quality }) => Number.isFinite(quality) && quality > 0)
    .sort((a, b) => b.quality - a.quality || a.index - b.index);

  return ranked.map(({ base }) => base).find(isLocale);
}
