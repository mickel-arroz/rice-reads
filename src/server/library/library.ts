import "server-only";

import { and, asc, desc, eq, inArray, like, sql, type SQL } from "drizzle-orm";

import { toCoverImage, type CoverImageFailure } from "@/server/covers/cover-image";
import { deleteCoverQuietly, type CoverStorage } from "@/server/covers/cover-storage";
import type { Db } from "@/server/db/client";
import { bookCategories, books, collectionBooks } from "@/server/db/schema";
import {
  applyStatusChange,
  initialStatus,
  type BookStatus,
  type StatusViolation,
} from "@/shared/book-status";
import type { BookFilters, BookSort } from "@/shared/book-filters";
import type { Book, BookChanges, NewBook } from "@/shared/books";
import type { CategoryCode } from "@/shared/categories";
import { failure, success, type Outcome } from "@/shared/outcome";
import { compareText, normalizeText } from "@/shared/text";

import { ownBook } from "./scope";
import { searchText } from "./search-text";

/** A book the user doesn't have (or that is someone else's). */
export type NotFound = "not-found";

/**
 * A user's library (their books and their Portadas). Every operation is scoped
 * to the session user's id: a book of another user is `not-found`, exactly
 * like one that doesn't exist. Failures are values (`Outcome`), never thrown.
 */
export type Library = {
  /** The new book, or the status rule it breaks (see `applyStatusChange`). */
  addBook(userId: string, book: NewBook): Promise<Outcome<Book, StatusViolation>>;
  getBook(userId: string, bookId: string): Promise<Outcome<Book, NotFound>>;
  /** Applies `changes` and returns the updated book, or the status rule they break. */
  updateBook(userId: string, bookId: string, changes: BookChanges): Promise<Outcome<Book, NotFound | StatusViolation>>;
  /** Deletes the book and its Portada. */
  removeBook(userId: string, bookId: string): Promise<Outcome<null, NotFound>>;
  /**
   * The user's books that match every filter, in the asked order (newest
   * first by default). See `book-filters.ts` for what each filter means.
   */
  listBooks(userId: string, filters?: BookFilters): Promise<Book[]>;
  /**
   * Converts `upload` to a Portada (ADR 0003) and makes it the book's,
   * deleting the previous image. Returns the updated book.
   */
  setCover(userId: string, bookId: string, upload: Uint8Array): Promise<Outcome<Book, NotFound | CoverImageFailure>>;
  /** Leaves the book without a Portada and returns it. */
  removeCover(userId: string, bookId: string): Promise<Outcome<Book, NotFound>>;
};

type BookRow = typeof books.$inferSelect;

export function createLibrary(db: Db, coverStorage: CoverStorage): Library {
  async function categoriesOf(bookIds: string[]): Promise<Map<string, CategoryCode[]>> {
    const byBook = new Map<string, CategoryCode[]>(bookIds.map((id) => [id, []]));
    if (bookIds.length === 0) return byBook;
    const rows = await db
      .select()
      .from(bookCategories)
      .where(inArray(bookCategories.bookId, bookIds))
      .orderBy(asc(bookCategories.code));
    for (const { bookId, code } of rows) byBook.get(bookId)?.push(code);
    return byBook;
  }

  const coverUrlOf = (row: BookRow) => (row.coverKey ? coverStorage.urlOf(row.coverKey) : null);

  async function withCategories(rows: BookRow[]): Promise<Book[]> {
    const categories = await categoriesOf(rows.map((row) => row.id));
    return rows.map((row) => toBook(row, categories.get(row.id) ?? [], coverUrlOf(row)));
  }

  async function oneBook(row: BookRow): Promise<Book> {
    const [book] = await withCategories([row]);
    return book;
  }

  async function findRow(userId: string, bookId: string): Promise<BookRow | undefined> {
    const scope = ownBook(userId, bookId);
    if (!scope) return undefined;
    const [row] = await db.select().from(books).where(scope);
    return row;
  }

  /**
   * Points the book at the image `key` and returns its row with the key it
   * replaced (undefined if the book is gone). The row is locked between the
   * read and the write, so of two racing uploads the second one replaces (and
   * its caller deletes) the first one's image instead of orphaning it.
   */
  async function swapCoverKey(scope: SQL, key: string | null): Promise<CoverSwap | undefined> {
    return db.transaction(async (tx) => {
      const [current] = await tx.select().from(books).where(scope).for("update");
      if (!current) return undefined;
      if (current.coverKey === key) return { row: current, previousKey: null };
      const [row] = await tx.update(books).set({ coverKey: key, updatedAt: new Date() }).where(scope).returning();
      return { row, previousKey: current.coverKey };
    });
  }

  return {
    async addBook(userId, { title, author, description, categories = [], ...change }) {
      const status = applyStatusChange(initialStatus, change, todayUtc());
      if (!status.ok) return status;
      const row = await db.transaction(async (tx) => {
        const [inserted] = await tx
          .insert(books)
          .values({
            userId,
            title,
            author,
            description: description ?? null,
            searchText: searchText(title, author),
            ...statusColumns(status.value),
          })
          .returning();
        if (categories.length > 0) {
          await tx.insert(bookCategories).values(categories.map((code) => ({ bookId: inserted.id, code })));
        }
        return inserted;
      });
      return success(toBook(row, categories.toSorted(), null));
    },

    async getBook(userId, bookId) {
      const row = await findRow(userId, bookId);
      return row ? success(await oneBook(row)) : failure("not-found");
    },

    async updateBook(userId, bookId, { categories, readingStatus, ownership, loan, ...fields }) {
      const scope = ownBook(userId, bookId);
      if (!scope) return failure("not-found");
      // Read, decide and write in one transaction, the row locked: two tabs
      // changing the status at once can't compute from a stale snapshot.
      return db.transaction(async (tx): Promise<Outcome<Book, NotFound | StatusViolation>> => {
        const [current] = await tx.select().from(books).where(scope).for("update");
        if (!current) return failure("not-found");
        const status = applyStatusChange(toStatus(current), { readingStatus, ownership, loan }, todayUtc());
        if (!status.ok) return status;

        const title = fields.title ?? current.title;
        const author = fields.author ?? current.author;
        const [updated] = await tx
          .update(books)
          .set({ ...fields, ...statusColumns(status.value), searchText: searchText(title, author), updatedAt: new Date() })
          .where(eq(books.id, current.id))
          .returning();
        if (categories) {
          await tx.delete(bookCategories).where(eq(bookCategories.bookId, current.id));
          if (categories.length > 0) {
            await tx.insert(bookCategories).values(categories.map((code) => ({ bookId: current.id, code })));
          }
          return success(toBook(updated, categories.toSorted(), coverUrlOf(updated)));
        }
        const kept = await tx
          .select({ code: bookCategories.code })
          .from(bookCategories)
          .where(eq(bookCategories.bookId, current.id))
          .orderBy(asc(bookCategories.code));
        return success(toBook(updated, kept.map(({ code }) => code), coverUrlOf(updated)));
      });
    },

    async removeBook(userId, bookId) {
      const scope = ownBook(userId, bookId);
      if (!scope) return failure("not-found");
      const [deleted] = await db.delete(books).where(scope).returning({ coverKey: books.coverKey });
      if (!deleted) return failure("not-found");
      if (deleted.coverKey) await deleteCoverQuietly(coverStorage, deleted.coverKey);
      return success(null);
    },

    async listBooks(userId, filters = {}) {
      const rows = await db
        .select()
        .from(books)
        .where(and(eq(books.userId, userId), ...filterConditions(filters)))
        .orderBy(...orderOf(filters.sort));
      return withCategories(sortRows(withAuthor(rows, filters.author), filters.sort));
    },

    async setCover(userId, bookId, upload) {
      const scope = ownBook(userId, bookId);
      // Checked before the image is processed; the swap below checks again.
      const exists = scope && (await db.select({ id: books.id }).from(books).where(scope))[0];
      if (!scope || !exists) return failure("not-found");
      const image = await toCoverImage(upload);
      if (!image.ok) return image;

      // A new key per upload keeps every stored image immutable (cacheable forever).
      const key = `${bookId}/${crypto.randomUUID()}.webp`;
      await coverStorage.put(key, image.value);
      const swapped = await swapCoverKey(scope, key);
      if (!swapped) {
        await deleteCoverQuietly(coverStorage, key);
        return failure("not-found");
      }
      if (swapped.previousKey) await deleteCoverQuietly(coverStorage, swapped.previousKey);
      return success(await oneBook(swapped.row));
    },

    async removeCover(userId, bookId) {
      const scope = ownBook(userId, bookId);
      const swapped = scope && (await swapCoverKey(scope, null));
      if (!swapped) return failure("not-found");
      if (swapped.previousKey) await deleteCoverQuietly(coverStorage, swapped.previousKey);
      return success(await oneBook(swapped.row));
    },
  };
}

type CoverSwap = { row: BookRow; previousKey: string | null };

/** The SQL conditions of `filters` (all must hold). The author is matched in `withAuthor`. */
function filterConditions({ q, readingStatuses, ownerships, categories, collections }: BookFilters): SQL[] {
  const conditions: SQL[] = [];
  if (readingStatuses) conditions.push(inArray(books.readingStatus, readingStatuses));
  if (ownerships) conditions.push(inArray(books.ownership, ownerships));
  if (categories) {
    conditions.push(
      sql`exists (select 1 from ${bookCategories} where ${bookCategories.bookId} = ${books.id} and ${inArray(bookCategories.code, categories)})`,
    );
  }
  if (collections) {
    // A link only ever joins a user's book to one of their own collections, so
    // another user's collection id simply matches nothing.
    conditions.push(
      sql`exists (select 1 from ${collectionBooks} where ${collectionBooks.bookId} = ${books.id} and ${inArray(collectionBooks.collectionId, collections)})`,
    );
  }
  for (const word of normalizeText(q ?? "").split(/\s+/).filter(Boolean)) {
    conditions.push(like(books.searchText, `%${escapeLike(word)}%`));
  }
  return conditions;
}

/**
 * The rows by `author`, ignoring case and accents ("garcia marquez" finds
 * "García Márquez"). Compared here, like the sorting, because Postgres can't
 * drop accents without an extension (and its collation depends on how the
 * database was created).
 */
function withAuthor(rows: BookRow[], author: string | undefined): BookRow[] {
  if (!author) return rows;
  const wanted = normalizeText(author);
  return rows.filter((row) => normalizeText(row.author) === wanted);
}

/** The SQL order of a sort; title and author are re-sorted in `sortRows`. */
function orderOf(sort: BookSort = "newest") {
  // The loans: the longest out first.
  if (sort === "lent") return [asc(books.lentSince), asc(books.createdAt), asc(books.id)];
  return [desc(books.createdAt), desc(books.id)];
}

/** Rows in the asked order, compared like a reader expects; ties keep the SQL order (newest first). */
function sortRows(rows: BookRow[], sort: BookSort = "newest"): BookRow[] {
  if (sort !== "title" && sort !== "author") return rows;
  const byTitle = (a: BookRow, b: BookRow) => compareText(a.title, b.title);
  const byAuthor = (a: BookRow, b: BookRow) => compareText(a.author, b.author) || byTitle(a, b);
  return rows.toSorted(sort === "title" ? byTitle : byAuthor);
}

/** `text` with LIKE's wildcards escaped, so it matches literally. */
function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (char) => `\\${char}`);
}

/** Today as `YYYY-MM-DD`, the default start of a loan. */
function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

/** The status stored in a row (the inverse of `statusColumns`). */
function toStatus({ readingStatus, ownership, lentTo, lentSince }: BookRow): BookStatus {
  return { readingStatus, ownership, loan: lentTo && lentSince ? { to: lentTo, since: lentSince } : null };
}

/** A status as the columns that store it. */
function statusColumns({ readingStatus, ownership, loan }: BookStatus) {
  return { readingStatus, ownership, lentTo: loan?.to ?? null, lentSince: loan?.since ?? null };
}

function toBook(row: BookRow, categories: CategoryCode[], coverUrl: string | null): Book {
  return {
    id: row.id,
    title: row.title,
    author: row.author,
    description: row.description,
    categories,
    ...toStatus(row),
    coverUrl,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
