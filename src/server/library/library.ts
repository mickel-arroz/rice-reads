import "server-only";

import { and, asc, desc, eq, inArray } from "drizzle-orm";

import { deleteCoverQuietly, type CoverStorage } from "@/server/covers/cover-storage";
import type { Db } from "@/server/db/client";
import { bookCategories, books } from "@/server/db/schema";
import type { Book, BookChanges, NewBook } from "@/shared/books";
import type { CategoryCode } from "@/shared/categories";

import { searchText } from "./search-text";

/**
 * A user's library (their books). Every operation is scoped to the session
 * user's id: a book of another user behaves exactly like one that doesn't exist.
 */
export type Library = {
  addBook(userId: string, book: NewBook): Promise<Book>;
  /** The book, or null if the user has no book with that id. */
  getBook(userId: string, bookId: string): Promise<Book | null>;
  /** Applies `changes` and returns the updated book, or null if the user has no such book. */
  updateBook(userId: string, bookId: string, changes: BookChanges): Promise<Book | null>;
  /** Whether the book existed (and is now gone, with its Portada). */
  removeBook(userId: string, bookId: string): Promise<boolean>;
  /** The user's books, newest first. */
  listBooks(userId: string): Promise<Book[]>;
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
    async addBook(userId, { title, author, description, categories = [] }) {
      const row = await db.transaction(async (tx) => {
        const [inserted] = await tx
          .insert(books)
          .values({
            userId,
            title,
            author,
            description: description ?? null,
            searchText: searchText(title, author),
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

    async updateBook(userId, bookId, { categories, ...fields }) {
      const current = await findRow(userId, bookId);
      if (!current) return null;
      await db.transaction(async (tx) => {
        const title = fields.title ?? current.title;
        const author = fields.author ?? current.author;
        await tx
          .update(books)
          .set({ ...fields, searchText: searchText(title, author), updatedAt: new Date() })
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

    async listBooks(userId) {
      const rows = await db
        .select()
        .from(books)
        .where(eq(books.userId, userId))
        .orderBy(desc(books.createdAt), desc(books.id));
      return withCategories(rows);
    },
  };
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
