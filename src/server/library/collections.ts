import "server-only";

import { and, desc, eq, inArray } from "drizzle-orm";

import type { Db } from "@/server/db/client";
import { books, collectionBooks, collections } from "@/server/db/schema";
import type { Collection, CollectionInput } from "@/shared/collections";
import { failure, success, type Outcome } from "@/shared/outcome";
import { compareText } from "@/shared/text";

import type { NotFound } from "./library";
import { ownBook, ownCollection } from "./scope";

/** The user already has a collection with that name (ignoring case). */
export type NameTaken = "name-taken";

/**
 * A user's Colecciones. Every operation is scoped to the session user's id: a
 * collection or a book of another user is `not-found`, exactly like one that
 * doesn't exist. Failures are values (`Outcome`), never thrown.
 */
export type Collections = {
  /** The user's collections, by name (ignoring case and accents). */
  listCollections(userId: string): Promise<Collection[]>;
  /** The new, empty collection. */
  createCollection(userId: string, input: CollectionInput): Promise<Outcome<Collection, NameTaken>>;
  renameCollection(userId: string, collectionId: string, input: CollectionInput): Promise<Outcome<Collection, NotFound | NameTaken>>;
  /** Deletes the collection. Its books stay in the library. */
  removeCollection(userId: string, collectionId: string): Promise<Outcome<null, NotFound>>;
  /**
   * Puts the book in the collection (doing nothing if it already is) and
   * returns the collection; `not-found` if either isn't the user's.
   */
  addBook(userId: string, collectionId: string, bookId: string): Promise<Outcome<Collection, NotFound>>;
  /** Takes the book out of the collection; `not-found` if either isn't the user's. */
  removeBook(userId: string, collectionId: string, bookId: string): Promise<Outcome<Collection, NotFound>>;
};

type CollectionRow = typeof collections.$inferSelect;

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

  async function oneCollection(row: CollectionRow): Promise<Collection> {
    const [collection] = await withBooks([row]);
    return collection;
  }

  /** The collection, if both it and the book are the user's. */
  async function findPair(userId: string, collectionId: string, bookId: string): Promise<CollectionRow | undefined> {
    const collectionScope = ownCollection(userId, collectionId);
    const bookScope = ownBook(userId, bookId);
    if (!collectionScope || !bookScope) return undefined;
    const [[row], [book]] = await Promise.all([
      db.select().from(collections).where(collectionScope),
      db.select({ id: books.id }).from(books).where(bookScope),
    ]);
    return book ? row : undefined;
  }

  return {
    async listCollections(userId) {
      const rows = await db.select().from(collections).where(eq(collections.userId, userId));
      return withBooks(rows.toSorted((a, b) => compareText(a.name, b.name) || a.id.localeCompare(b.id)));
    },

    async createCollection(userId, { name }) {
      const rows = await uniqueName(() => db.insert(collections).values({ userId, name }).returning());
      return rows.ok ? success(toCollection(rows.value[0], [])) : rows;
    },

    async renameCollection(userId, collectionId, { name }) {
      const scope = ownCollection(userId, collectionId);
      if (!scope) return failure("not-found");
      const rows = await uniqueName(() =>
        db.update(collections).set({ name, updatedAt: new Date() }).where(scope).returning(),
      );
      if (!rows.ok) return rows;
      const [row] = rows.value;
      return row ? success(await oneCollection(row)) : failure("not-found");
    },

    async removeCollection(userId, collectionId) {
      const scope = ownCollection(userId, collectionId);
      if (!scope) return failure("not-found");
      const deleted = await db.delete(collections).where(scope).returning({ id: collections.id });
      return deleted.length > 0 ? success(null) : failure("not-found");
    },

    async addBook(userId, collectionId, bookId) {
      const row = await findPair(userId, collectionId, bookId);
      if (!row) return failure("not-found");
      await db.insert(collectionBooks).values({ collectionId: row.id, bookId }).onConflictDoNothing();
      return success(await oneCollection(row));
    },

    async removeBook(userId, collectionId, bookId) {
      const row = await findPair(userId, collectionId, bookId);
      if (!row) return failure("not-found");
      await db
        .delete(collectionBooks)
        .where(and(eq(collectionBooks.collectionId, row.id), eq(collectionBooks.bookId, bookId)));
      return success(await oneCollection(row));
    },
  };
}

/** Runs `write`, turning a unique-name violation into `name-taken`. */
async function uniqueName<T>(write: () => Promise<T>): Promise<Outcome<T, NameTaken>> {
  try {
    return success(await write());
  } catch (error) {
    if (isUniqueViolation(error)) return failure("name-taken");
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
