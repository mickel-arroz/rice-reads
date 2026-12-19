import { useFormatter } from "next-intl";

// A loan's since-when is a calendar day (`YYYY-MM-DD`) with no time zone.

/** Today in the user's time zone, as `YYYY-MM-DD` (the default start of a loan). */
export function localToday(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Formats a loan's `YYYY-MM-DD` day in the app's language, the same in every time zone. */
export function useFormatLoanDay(): (since: string) => string {
  const format = useFormatter();
  return (since) => format.dateTime(new Date(`${since}T00:00:00Z`), { dateStyle: "medium", timeZone: "UTC" });
}
