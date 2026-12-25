import "server-only";

import { and, eq, type SQL } from "drizzle-orm";

import { books, collections } from "@/server/db/schema";

// Every read or write of a user's book or collection goes through these, so
// the id check and the user scope can't drift apart: another user's row
// behaves exactly like one that doesn't exist.

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Ids that aren't UUIDs can't match any row (and would make Postgres throw). */
export function isUuid(value: string): boolean {
  return uuidPattern.test(value);
}

/** The condition that matches the user's book `bookId`, or undefined if no row could match. */
export function ownBook(userId: string, bookId: string): SQL | undefined {
  return isUuid(bookId) ? and(eq(books.id, bookId), eq(books.userId, userId)) : undefined;
}

/** The condition that matches the user's collection `collectionId`, or undefined if no row could match. */
export function ownCollection(userId: string, collectionId: string): SQL | undefined {
  return isUuid(collectionId) ? and(eq(collections.id, collectionId), eq(collections.userId, userId)) : undefined;
}
