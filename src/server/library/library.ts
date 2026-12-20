import "server-only";

import { and, asc, desc, eq, inArray, like, sql, type SQL } from "drizzle-orm";

import { deleteCoverQuietly, type CoverStorage } from "@/server/covers/cover-storage";
import type { Db } from "@/server/db/client";
import { bookCategories, books, collectionBooks } from "@/server/db/schema";
import {
  applyStatusChange,
  initialStatus,
  type BookStatus,
  type StatusChange,
  type StatusViolation,
} from "@/shared/book-status";
import type { BookFilters, BookSort } from "@/shared/book-filters";
import type { Book, BookChanges, NewBook } from "@/shared/books";
import type { CategoryCode } from "@/shared/categories";

import { normalizeForSearch, searchText } from "./search-text";

/**
 * Thrown by `addBook` and `updateBook` when the reading status, ownership and
 * loan asked for break a domain rule (see `applyStatusChange`).
 */
export class BookStatusError extends Error {
  constructor(readonly violation: StatusViolation) {
    super(`Invalid book status: ${violation}`);
    this.name = "BookStatusError";
  }
}

/**
 * A user's library (their books). Every operation is scoped to the session
 * user's id: a book of another user behaves exactly like one that doesn't exist.
 */
export type Library = {
  /** Throws `BookStatusError` if its status breaks a rule. */
  addBook(userId: string, book: NewBook): Promise<Book>;
  /** The book, or null if the user has no book with that id. */
  getBook(userId: string, bookId: string): Promise<Book | null>;
  /**
   * Applies `changes` and returns the updated book, or null if the user has no
   * such book. Throws `BookStatusError` if the resulting status breaks a rule.
   */
  updateBook(userId: string, bookId: string, changes: BookChanges): Promise<Book | null>;
  /** Whether the book existed (and is now gone, with its Portada). */
  removeBook(userId: string, bookId: string): Promise<boolean>;
  /**
   * The user's books that match every filter, in the asked order (newest
   * first by default). See `book-filters.ts` for what each filter means.
   */
  listBooks(userId: string, filters?: BookFilters): Promise<Book[]>;
  /** The user's lent books, the longest out first. */
  listLoans(userId: string): Promise<Book[]>;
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
    for (const { bookId, code } of rows) byBook.get(bookId)?.push(code as CategoryCode);
    return byBook;
  }

  async function withCategories(rows: BookRow[]): Promise<Book[]> {
    const categories = await categoriesOf(rows.map((row) => row.id));
    return rows.map((row) =>
      toBook(row, categories.get(row.id) ?? [], row.coverKey ? coverStorage.urlOf(row.coverKey) : null),
    );
  }

  async function findRow(userId: string, bookId: string): Promise<BookRow | undefined> {
    if (!isUuid(bookId)) return undefined;
    const [row] = await db
      .select()
      .from(books)
      .where(and(eq(books.id, bookId), eq(books.userId, userId)));
    return row;
  }

  async function getBook(userId: string, bookId: string): Promise<Book | null> {
    const row = await findRow(userId, bookId);
    if (!row) return null;
    const [book] = await withCategories([row]);
    return book;
  }

  return {
    async addBook(userId, { title, author, description, categories = [], ...change }) {
      const status = statusColumns(nextStatus(initialStatus, change));
      const row = await db.transaction(async (tx) => {
        const [inserted] = await tx
          .insert(books)
          .values({
            userId,
            title,
            author,
            description: description ?? null,
            searchText: searchText(title, author),
            ...status,
          })
          .returning();
        if (categories.length > 0) {
          await tx.insert(bookCategories).values(categories.map((code) => ({ bookId: inserted.id, code })));
        }
        return inserted;
      });
      const [book] = await withCategories([row]);
      return book;
    },

    getBook,

    async updateBook(userId, bookId, { categories, readingStatus, ownership, loan, ...fields }) {
      const current = await findRow(userId, bookId);
      if (!current) return null;
      const status = statusColumns(nextStatus(toStatus(current), { readingStatus, ownership, loan }));
      await db.transaction(async (tx) => {
        const title = fields.title ?? current.title;
        const author = fields.author ?? current.author;
        await tx
          .update(books)
          .set({ ...fields, ...status, searchText: searchText(title, author), updatedAt: new Date() })
          .where(eq(books.id, current.id));
        if (categories) {
          await tx.delete(bookCategories).where(eq(bookCategories.bookId, current.id));
          if (categories.length > 0) {
            await tx.insert(bookCategories).values(categories.map((code) => ({ bookId: current.id, code })));
          }
        }
      });
      return getBook(userId, bookId);
    },

    async removeBook(userId, bookId) {
      if (!isUuid(bookId)) return false;
      const deleted = await db
        .delete(books)
        .where(and(eq(books.id, bookId), eq(books.userId, userId)))
        .returning({ coverKey: books.coverKey });
      const coverKey = deleted[0]?.coverKey;
      if (coverKey) await deleteCoverQuietly(coverStorage, coverKey);
      return deleted.length > 0;
    },

    async listBooks(userId, filters = {}) {
      const rows = await db
        .select()
        .from(books)
        .where(and(eq(books.userId, userId), ...filterConditions(filters)))
        .orderBy(desc(books.createdAt), desc(books.id));
      return withCategories(sortRows(rows, filters.sort));
    },

    async listLoans(userId) {
      const rows = await db
        .select()
        .from(books)
        .where(and(eq(books.userId, userId), eq(books.ownership, "lent")))
        .orderBy(asc(books.lentSince), asc(books.createdAt), asc(books.id));
      return withCategories(rows);
    },
  };
}

/** The SQL conditions of `filters` (all must hold). */
function filterConditions({ q, readingStatuses, ownerships, categories, collections, author }: BookFilters): SQL[] {
  const conditions: SQL[] = [];
  if (author) conditions.push(eq(books.author, author));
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
  for (const word of normalizeForSearch(q ?? "").split(/\s+/).filter(Boolean)) {
    conditions.push(like(books.searchText, `%${escapeLike(word)}%`));
  }
  return conditions;
}

// Compares text the way a reader expects: ignoring case and accents, with
// numbers in numeric order. Done here rather than in SQL because Postgres'
// collation depends on how the database was created.
const collator = new Intl.Collator("es", { sensitivity: "base", numeric: true });

/** Rows (newest first) in the asked order; ties keep the newest first. */
function sortRows(rows: BookRow[], sort: BookSort = "newest"): BookRow[] {
  if (sort === "newest") return rows;
  const byTitle = (a: BookRow, b: BookRow) => collator.compare(a.title, b.title);
  const byAuthor = (a: BookRow, b: BookRow) => collator.compare(a.author, b.author) || byTitle(a, b);
  return rows.toSorted(sort === "title" ? byTitle : byAuthor);
}

/** `text` with LIKE's wildcards escaped, so it matches literally. */
function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (char) => `\\${char}`);
}

/** The status after `change`, or a `BookStatusError` naming the rule it breaks. */
function nextStatus(current: BookStatus, change: StatusChange): BookStatus {
  const result = applyStatusChange(current, change, todayUtc());
  if (!result.ok) throw new BookStatusError(result.violation);
  return result.status;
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
    readingStatus: row.readingStatus,
    ownership: row.ownership,
    loan: row.lentTo && row.lentSince ? { to: row.lentTo, since: row.lentSince } : null,
    coverUrl,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Ids that aren't UUIDs can't match any book (and would make Postgres throw). */
export function isUuid(value: string): boolean {
  return uuidPattern.test(value);
}
