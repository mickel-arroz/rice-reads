// How the app compares text a reader typed: the same rules on the server
// (search, author filter, recommendations) and in the browser.

/**
 * Text lowercased, without accents and surrounding spaces ("  García " ⇒
 * "garcia"), so two spellings that differ only in case or accents match.
 */
export function normalizeText(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

// Ignores case and accents and puts numbers in numeric order ("Tomo 2" before
// "Tomo 10"). One locale everywhere, so every list sorts the same way.
const collator = new Intl.Collator("es", { sensitivity: "base", numeric: true });

/** Orders two texts the way a reader expects (for `Array.prototype.sort`). */
export function compareText(a: string, b: string): number {
  return collator.compare(a, b);
}
