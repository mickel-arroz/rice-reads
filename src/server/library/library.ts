import "server-only";

import { and, count, desc, eq, inArray, like, sql, type SQL } from "drizzle-orm";

import { toCoverImage, type CoverImageFailure } from "@/server/covers/cover-image";
import { deleteCoverQuietly, type CoverStorage } from "@/server/covers/cover-storage";
import type { Db } from "@/server/db/client";
import { books, collectionBooks, nextReads } from "@/server/db/schema";
import {
  applyStatusChange,
  initialStatus,
  type BookStatus,
  type StatusViolation,
} from "@/shared/book-status";
import type { BookFilters } from "@/shared/book-filters";
import { canBeRated, type Book, type BookChanges, type BookPage, type BookPageRequest, type NewBook } from "@/shared/books";
import { failure, success, type Outcome } from "@/shared/outcome";
import { compareText, normalizeText } from "@/shared/text";

import { afterCursor, bookOrder, cursorOf, type OrderKey } from "./book-order";
import { isBeingAsked } from "./ai-claim";
import { ownBook } from "./scope";
import { searchText } from "./search-text";

/** A book the user doesn't have (or that is someone else's). */
export type NotFound = "not-found";

/** A rating for a book that is neither read nor abandoned. */
export type RatingViolation = "ratingOnlyWhenFinished";

/** A cursor that didn't come from a previous batch. */
export type InvalidCursor = "invalid-cursor";

/**
 * A user's library (their books and their Portadas). Every operation is scoped
 * to the session user's id: a book of another user is `not-found`, exactly
 * like one that doesn't exist. Failures are values (`Outcome`), never thrown.
 */
export type Library = {
  /** The new book, or the status rule it breaks (see `applyStatusChange`). */
  addBook(userId: string, book: NewBook): Promise<Outcome<Book, StatusViolation>>;
  getBook(userId: string, bookId: string): Promise<Outcome<Book, NotFound>>;
  /**
   * Applies `changes` and returns the updated book, or the rule they break.
   * Marking it as read (it wasn't) requests a new next read (`NextReads`);
   * another title or author drops the Resumen IA, which was about another book.
   */
  updateBook(
    userId: string,
    bookId: string,
    changes: BookChanges,
  ): Promise<Outcome<Book, NotFound | StatusViolation | RatingViolation>>;
  /** Deletes the book and its Portada. */
  removeBook(userId: string, bookId: string): Promise<Outcome<null, NotFound>>;
  /**
   * The user's books that match every filter, in the asked order (newest
   * first by default). See `book-filters.ts` for what each filter means.
   */
  listBooks(userId: string, filters?: BookFilters): Promise<Book[]>;
  /**
   * One batch of that same list, with how many books match in all (ADR 0007).
   * The next batch starts after the last book of this one, even if books were
   * added or deleted meanwhile.
   */
  listBookPage(userId: string, filters: BookFilters, page: BookPageRequest): Promise<Outcome<BookPage, InvalidCursor>>;
  /**
   * The distinct authors of the whole library, alphabetically. Spellings that
   * differ only in case or accents are one author, as the author filter treats
   * them; the newest book's spelling stands for them.
   */
  listAuthors(userId: string): Promise<string[]>;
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
  const coverUrlOf = (row: BookRow) => (row.coverKey ? coverStorage.urlOf(row.coverKey) : null);

  const bookOf = (row: BookRow) => toBook(row, coverUrlOf(row));

  async function findRow(userId: string, bookId: string): Promise<BookRow | undefined> {
    const scope = ownBook(userId, bookId);
    if (!scope) return undefined;
    const [row] = await db.select().from(books).where(scope);
    return row;
  }

  /**
   * What orders the user's books that match every filter, already in order.
   * The order (and the author filter) is decided here and not in SQL because
   * Postgres can't compare like a reader expects (accents, numbers) without
   * depending on how the database was created; only these few columns are read
   * for the whole list, and the full rows for the batch asked for.
   */
  async function orderedKeys(userId: string, filters: BookFilters): Promise<OrderKey[]> {
    const keys = await db
      .select({
        id: books.id,
        title: books.title,
        author: books.author,
        ratingStars: books.ratingStars,
        readingStatus: books.readingStatus,
        lentSince: books.lentSince,
        // Microseconds: two books added in the same millisecond keep their order.
        createdAt: sql`(extract(epoch from ${books.createdAt}) * 1000000)::bigint`.mapWith(Number),
      })
      .from(books)
      .where(and(eq(books.userId, userId), ...filterConditions(filters)));
    return withAuthors(keys, filters.authors)
      .map(({ ratingStars, readingStatus, ...key }) => ({
        ...key,
        stars: canBeRated(readingStatus) ? ratingStars : null,
      }))
      .toSorted(bookOrder(filters.sort));
  }

  /** The books of `keys`, in their order. */
  async function booksOf(keys: OrderKey[]): Promise<Book[]> {
    if (keys.length === 0) return [];
    const rows = await db.select().from(books).where(inArray(books.id, keys.map((key) => key.id)));
    const byId = new Map(rows.map((row) => [row.id, row]));
    return keys.flatMap((key) => byId.get(key.id) ?? []).map(bookOf);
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
    async addBook(userId, { title, author, ...change }) {
      const status = applyStatusChange(initialStatus, change, todayUtc());
      if (!status.ok) return status;
      const [row] = await db
        .insert(books)
        .values({ userId, title, author, searchText: searchText(title, author), ...statusColumns(status.value) })
        .returning();
      return success(bookOf(row));
    },

    async getBook(userId, bookId) {
      const row = await findRow(userId, bookId);
      return row ? success(bookOf(row)) : failure("not-found");
    },

    async updateBook(userId, bookId, { readingStatus, ownership, loan, rating, ...fields }) {
      const scope = ownBook(userId, bookId);
      if (!scope) return failure("not-found");
      // Read, decide and write in one transaction, the row locked: two tabs
      // changing the status at once can't compute from a stale snapshot.
      return db.transaction(async (tx): Promise<Outcome<Book, NotFound | StatusViolation | RatingViolation>> => {
        const [current] = await tx.select().from(books).where(scope).for("update");
        if (!current) return failure("not-found");
        const status = applyStatusChange(toStatus(current), { readingStatus, ownership, loan }, todayUtc());
        if (!status.ok) return status;
        if (rating && !canBeRated(status.value.readingStatus)) return failure("ratingOnlyWhenFinished");

        const title = fields.title ?? current.title;
        const author = fields.author ?? current.author;
        const search = searchText(title, author);
        const [updated] = await tx
          .update(books)
          .set({
            title,
            author,
            searchText: search,
            ...statusColumns(status.value),
            ...(rating !== undefined && { ratingStars: rating?.stars ?? null, ratingComment: rating?.comment ?? null }),
            // Only a real change of title or author: fixing an accent keeps the summary.
            ...(search !== current.searchText && { summary: null, summaryRequestedAt: null }),
            updatedAt: new Date(),
          })
          .where(eq(books.id, current.id))
          .returning();
        if (updated.readingStatus === "read" && current.readingStatus !== "read") {
          const request = {
            finishedBookId: updated.id,
            status: "requested" as const,
            askedAt: null,
            bookId: null,
            suggestion: null,
            reason: null,
          };
          await tx
            .insert(nextReads)
            .values({ userId, ...request })
            .onConflictDoUpdate({ target: nextReads.userId, set: request });
        }
        return success(bookOf(updated));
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
      return booksOf(await orderedKeys(userId, filters));
    },

    async listBookPage(userId, filters, { limit, cursor }) {
      const [keys, [library]] = await Promise.all([
        orderedKeys(userId, filters),
        db.select({ total: count() }).from(books).where(eq(books.userId, userId)),
      ]);
      const rest = cursor === undefined ? keys : afterCursor(keys, cursor, filters.sort);
      if (!rest) return failure("invalid-cursor");
      const batch = rest.slice(0, limit);
      return success({
        books: await booksOf(batch),
        total: keys.length,
        libraryTotal: library.total,
        nextCursor: batch.length < rest.length ? cursorOf(batch[batch.length - 1]) : null,
      });
    },

    async listAuthors(userId) {
      const rows = await db
        .select({ author: books.author })
        .from(books)
        .where(eq(books.userId, userId))
        .orderBy(desc(books.createdAt), desc(books.id));
      const byKey = new Map<string, string>();
      for (const { author } of rows) {
        const key = normalizeText(author);
        if (!byKey.has(key)) byKey.set(key, author);
      }
      return [...byKey.values()].toSorted(compareText);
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
      return success(bookOf(swapped.row));
    },

    async removeCover(userId, bookId) {
      const scope = ownBook(userId, bookId);
      const swapped = scope && (await swapCoverKey(scope, null));
      if (!swapped) return failure("not-found");
      if (swapped.previousKey) await deleteCoverQuietly(coverStorage, swapped.previousKey);
      return success(bookOf(swapped.row));
    },
  };
}

type CoverSwap = { row: BookRow; previousKey: string | null };

/** The SQL conditions of `filters` (all must hold). The authors are matched in `withAuthors`. */
function filterConditions({ q, readingStatuses, ownerships, collections }: BookFilters): SQL[] {
  const conditions: SQL[] = [];
  if (readingStatuses) conditions.push(inArray(books.readingStatus, readingStatuses));
  if (ownerships) conditions.push(inArray(books.ownership, ownerships));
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
 * The rows by any of `authors`, ignoring case and accents ("garcia marquez" finds
 * "García Márquez"). Compared here, like the sorting, because Postgres can't
 * drop accents without an extension (and its collation depends on how the
 * database was created).
 */
function withAuthors<Row extends { author: string }>(rows: Row[], authors: string[] | undefined): Row[] {
  if (!authors) return rows;
  const wanted = new Set(authors.map(normalizeText));
  return rows.filter((row) => wanted.has(normalizeText(row.author)));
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

function toBook(row: BookRow, coverUrl: string | null): Book {
  return {
    id: row.id,
    title: row.title,
    author: row.author,
    ...toStatus(row),
    coverUrl,
    summary: row.summary,
    summaryPending: row.summary === null && isBeingAsked(row.summaryRequestedAt),
    rating:
      row.ratingStars && canBeRated(row.readingStatus) ? { stars: row.ratingStars, comment: row.ratingComment } : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
