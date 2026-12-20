import "server-only";

import { normalizeText } from "@/shared/text";

/**
 * What a book's text search looks in: its title and author, lowercased and
 * without accents (`normalizeText`). Queries are normalized the same way.
 */
export function searchText(title: string, author: string): string {
  return normalizeText(`${title} ${author}`);
}
