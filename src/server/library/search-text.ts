import "server-only";

/**
 * Text lowercased and without accents ("García" ⇒ "garcia"), so a search
 * matches regardless of case and accents. Queries must be normalized the same way.
 */
export function normalizeForSearch(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

/** What a book's text search looks in: its title and author. */
export function searchText(title: string, author: string): string {
  return normalizeForSearch(`${title} ${author}`);
}
