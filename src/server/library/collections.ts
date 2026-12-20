import "server-only";

import { and, desc, eq, inArray } from "drizzle-orm";

import type { Db } from "@/server/db/client";
import { books, collectionBooks, collections } from "@/server/db/schema";
import type { Collection, CollectionInput } from "@/shared/collections";

import { isUuid } from "./library";

/**
 * What `createCollection` and `renameCollection` answer when the user already
 * has a collection with that name (ignoring case). A value rather than an
 * exception: each Next.js route bundle has its own copy of an error class, so
 * `instanceof` fails across bundles.
 */
export const nameTaken = "name-taken" as const;
export type NameTaken = typeof nameTaken;

/**
 * A user's Colecciones. Every operation is scoped to the session user's id: a
 * collection or a book of another user behaves exactly like one that doesn't
 * exist (`null`/`false`).
 */
export type Collections = {
  /** The user's collections, by name (ignoring case and accents). */
  listCollections(userId: string): Promise<Collection[]>;
  /** The new, empty collection, or `nameTaken`. */
  createCollection(userId: string, input: CollectionInput): Promise<Collection | NameTaken>;
  /** The renamed collection, `nameTaken`, or null if the user has none with that id. */
  renameCollection(userId: string, collectionId: string, input: CollectionInput): Promise<Collection | NameTaken | null>;
  /** Whether the collection existed. Its books stay in the library. */
  removeCollection(userId: string, collectionId: string): Promise<boolean>;
  /**
   * Puts the book in the collection (doing nothing if it already is) and
   * returns the collection, or null if either isn't the user's.
   */
  addBook(userId: string, collectionId: string, bookId: string): Promise<Collection | null>;
  /** Takes the book out of the collection, or null if either isn't the user's. */
  removeBook(userId: string, collectionId: string, bookId: string): Promise<Collection | null>;
};

type CollectionRow = typeof collections.$inferSelect;

const collator = new Intl.Collator("es", { sensitivity: "base", numeric: true });

export function createCollections(db: Db): Collections {
  async function withBooks(rows: CollectionRow[]): Promise<Collection[]> {
    const ids = rows.map((row) => row.id);
    const links =
      ids.length === 0
        ? []
        : await db
            .select({ collectionId: collectionBooks.collectionId, bookId: collectionBooks.bookId })
            .from(collectionBooks)
            .where(inArray(collectionBooks.collectionId, ids))
            .orderBy(desc(collectionBooks.addedAt), desc(collectionBooks.bookId));
    const bookIds = new Map<string, string[]>(ids.map((id) => [id, []]));
    for (const link of links) bookIds.get(link.collectionId)?.push(link.bookId);
    return rows.map((row) => toCollection(row, bookIds.get(row.id) ?? []));
  }

  async function getCollection(userId: string, collectionId: string): Promise<Collection | null> {
    const row = await findRow(userId, collectionId);
    if (!row) return null;
    const [collection] = await withBooks([row]);
    return collection;
  }

  async function findRow(userId: string, collectionId: string): Promise<CollectionRow | undefined> {
    if (!isUuid(collectionId)) return undefined;
    const [row] = await db
      .select()
      .from(collections)
      .where(and(eq(collections.id, collectionId), eq(collections.userId, userId)));
    return row;
  }

  async function ownsBook(userId: string, bookId: string): Promise<boolean> {
    if (!isUuid(bookId)) return false;
    const [row] = await db
      .select({ id: books.id })
      .from(books)
      .where(and(eq(books.id, bookId), eq(books.userId, userId)));
    return Boolean(row);
  }

  /** The collection and the book, if both are the user's. */
  async function findPair(userId: string, collectionId: string, bookId: string) {
    const [row, owns] = await Promise.all([findRow(userId, collectionId), ownsBook(userId, bookId)]);
    return row && owns ? row : undefined;
  }

  return {
    async listCollections(userId) {
      const rows = await db.select().from(collections).where(eq(collections.userId, userId));
      return withBooks(rows.toSorted((a, b) => collator.compare(a.name, b.name) || a.id.localeCompare(b.id)));
    },

    async createCollection(userId, { name }) {
      const rows = await uniqueName(() => db.insert(collections).values({ userId, name }).returning());
      return rows === nameTaken ? nameTaken : toCollection(rows[0], []);
    },

    async renameCollection(userId, collectionId, { name }) {
      if (!isUuid(collectionId)) return null;
      const rows = await uniqueName(() =>
        db
          .update(collections)
          .set({ name, updatedAt: new Date() })
          .where(and(eq(collections.id, collectionId), eq(collections.userId, userId)))
          .returning(),
      );
      if (rows === nameTaken) return nameTaken;
      if (rows.length === 0) return null;
      const [collection] = await withBooks(rows);
      return collection;
    },

    async removeCollection(userId, collectionId) {
      if (!isUuid(collectionId)) return false;
      const deleted = await db
        .delete(collections)
        .where(and(eq(collections.id, collectionId), eq(collections.userId, userId)))
        .returning({ id: collections.id });
      return deleted.length > 0;
    },

    async addBook(userId, collectionId, bookId) {
      const row = await findPair(userId, collectionId, bookId);
      if (!row) return null;
      await db.insert(collectionBooks).values({ collectionId: row.id, bookId }).onConflictDoNothing();
      return getCollection(userId, collectionId);
    },

    async removeBook(userId, collectionId, bookId) {
      const row = await findPair(userId, collectionId, bookId);
      if (!row) return null;
      await db
        .delete(collectionBooks)
        .where(and(eq(collectionBooks.collectionId, row.id), eq(collectionBooks.bookId, bookId)));
      return getCollection(userId, collectionId);
    },
  };
}

/** Runs `write`, turning a unique-name violation into `nameTaken`. */
async function uniqueName<T>(write: () => Promise<T>): Promise<T | NameTaken> {
  try {
    return await write();
  } catch (error) {
    if (isUniqueViolation(error)) return nameTaken;
    throw error;
  }
}

/** Postgres' unique_violation (23505), whether the driver wraps it (Drizzle does) or not. */
function isUniqueViolation(error: unknown): boolean {
  for (let current = error; current instanceof Object; current = (current as { cause?: unknown }).cause) {
    if ((current as { code?: unknown }).code === "23505") return true;
  }
  return false;
}

function toCollection(row: CollectionRow, bookIds: string[]): Collection {
  return {
    id: row.id,
    name: row.name,
    bookCount: bookIds.length,
    bookIds,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
