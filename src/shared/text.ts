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

/**
 * The text as one paragraph (line breaks and repeated spaces become a single
 * space), quoting with "", of at most `max` characters: a longer one is cut after its last
 * whole sentence that fits or, if that leaves too little, after a word with "…".
 */
export function singleParagraph(text: string, max: number): string {
  const paragraph = text.replace(/[\u00ab\u00bb\u201c\u201d]/g, '"').replace(/\s+/g, " ").trim();
  if (paragraph.length <= max) return paragraph;
  const sentences = /^.*[.!?…][")]*(?= )/.exec(paragraph.slice(0, max + 1))?.[0] ?? "";
  if (sentences.length >= max / 2) return sentences;
  const words = paragraph.slice(0, max);
  return `${words.slice(0, Math.max(words.lastIndexOf(" "), 0) || max - 1).replace(/[,;:]$/, "")}…`;
}
