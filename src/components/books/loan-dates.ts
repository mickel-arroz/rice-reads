import { format, parseISO } from "date-fns";
import { enUS, es } from "date-fns/locale";
import { useLocale } from "next-intl";

import type { Locale } from "@/i18n/locale";

// A loan's since-when is a calendar day (`YYYY-MM-DD`) with no time zone:
// date-fns reads and writes it as a local day, so it is the same day everywhere.

const dateLocales = { es, en: enUS } satisfies Record<Locale, unknown>;

/** Today in the user's time zone, as `YYYY-MM-DD` (the default start of a loan). */
export function localToday(now: Date = new Date()): string {
  return format(now, "yyyy-MM-dd");
}

/** Formats a loan's `YYYY-MM-DD` day in the app's language ("2 mar 2026", "Mar 2, 2026"). */
export function formatLoanDay(since: string, locale: Locale): string {
  return format(parseISO(since), "PP", { locale: dateLocales[locale] });
}

/** `formatLoanDay` in the app's language. */
export function useFormatLoanDay(): (since: string) => string {
  const locale = useLocale() as Locale;
  return (since) => formatLoanDay(since, locale);
}
