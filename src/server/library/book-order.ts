import "server-only";

import { z } from "zod";

import type { BookSort } from "@/shared/book-filters";
import { compareText } from "@/shared/text";

/** What a book is ordered by. */
export type OrderKey = {
  id: string;
  title: string;
  author: string;
  /** Set only while the book is lent (`YYYY-MM-DD`). */
  lentSince: string | null;
  /** Microseconds since the epoch. */
  createdAt: number;
};

type Compare = (a: OrderKey, b: OrderKey) => number;

const compare = (a: string | number, b: string | number) => (a < b ? -1 : a > b ? 1 : 0);

// Every order ends in the id, so it is total: a cursor has exactly one place in it.
const oldest: Compare = (a, b) => compare(a.createdAt, b.createdAt) || compare(a.id, b.id);
const newest: Compare = (a, b) => oldest(b, a);
const byTitle: Compare = (a, b) => compareText(a.title, b.title) || newest(a, b);

const orders: Record<BookSort, Compare> = {
  newest,
  title: byTitle,
  author: (a, b) => compareText(a.author, b.author) || byTitle(a, b),
  // The loans: the longest out first.
  lent: (a, b) => compare(a.lentSince ?? "", b.lentSince ?? "") || oldest(a, b),
};

/** How `sort` (newest first by default) orders two books, compared like a reader expects. */
export function bookOrder(sort: BookSort = "newest"): Compare {
  return orders[sort];
}

const cursorSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  author: z.string(),
  lentSince: z.string().nullable(),
  createdAt: z.number(),
});

/**
 * The cursor of the batch that follows `last`: the book's place in the order,
 * not its position in the list, so books added or deleted before it neither
 * repeat nor skip any. Opaque to the client.
 */
export function cursorOf({ id, title, author, lentSince, createdAt }: OrderKey): string {
  return Buffer.from(JSON.stringify({ id, title, author, lentSince, createdAt })).toString("base64url");
}

/** The `keys` (already in `sort` order) after `cursor`, or null if it isn't one of `cursorOf`. */
export function afterCursor(keys: OrderKey[], cursor: string, sort?: BookSort): OrderKey[] | null {
  const last = readCursor(cursor);
  if (!last) return null;
  const order = bookOrder(sort);
  const next = keys.findIndex((key) => order(key, last) > 0);
  return next === -1 ? [] : keys.slice(next);
}

function readCursor(cursor: string): OrderKey | null {
  try {
    return cursorSchema.safeParse(JSON.parse(Buffer.from(cursor, "base64url").toString())).data ?? null;
  } catch {
    return null;
  }
}
