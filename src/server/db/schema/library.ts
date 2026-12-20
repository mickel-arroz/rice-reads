import "server-only";

import { sql } from "drizzle-orm";
import { check, date, index, pgEnum, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

import { ownerships, readingStatuses } from "@/shared/books";
import { categoryCodes } from "@/shared/categories";

import { users } from "./auth";

// A user's library: their books and each book's categories (Thema codes).

export const readingStatusEnum = pgEnum("reading_status", readingStatuses);
export const ownershipEnum = pgEnum("ownership", ownerships);
export const categoryCodeEnum = pgEnum("category_code", categoryCodes);

export const books = pgTable(
  "books",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    author: text("author").notNull(),
    description: text("description"),
    /**
     * Title and author lowercased and without accents, written by the app on
     * every change, so search ignores case and accents on any Postgres.
     */
    searchText: text("search_text").notNull(),
    /** Storage key of the cover image, if any. */
    coverKey: text("cover_key"),
    /** Null for a wanted book. */
    readingStatus: readingStatusEnum("reading_status").default("pending"),
    ownership: ownershipEnum("ownership").notNull().default("owned"),
    /** Set only while the book is lent. */
    lentTo: text("lent_to"),
    lentSince: date("lent_since"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("books_user_id_created_at_idx").on(t.userId, t.createdAt),
    // The status rules of `applyStatusChange`, as a last line of defence.
    check("books_wanted_has_no_reading_status", sql`(${t.ownership} = 'wanted') = (${t.readingStatus} is null)`),
    check(
      "books_loan_only_when_lent",
      sql`case when ${t.ownership} = 'lent' then ${t.lentTo} is not null and ${t.lentSince} is not null
        else ${t.lentTo} is null and ${t.lentSince} is null end`,
    ),
  ],
);

export const bookCategories = pgTable(
  "book_categories",
  {
    bookId: uuid("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    /** A Thema code from `categoryCodes`. */
    code: categoryCodeEnum("code").notNull(),
  },
  (t) => [primaryKey({ columns: [t.bookId, t.code] }), index("book_categories_code_idx").on(t.code)],
);

/** A user's named group of books; the name is unique per user. */
export const collections = pgTable(
  "collections",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  // Unique ignoring case: "Favoritos" and "favoritos" are the same collection.
  (t) => [uniqueIndex("collections_user_id_name_idx").on(t.userId, sql`lower(${t.name})`)],
);

/** Which books are in which collection (many to many). Deleting either side drops the link only. */
export const collectionBooks = pgTable(
  "collection_books",
  {
    collectionId: uuid("collection_id")
      .notNull()
      .references(() => collections.id, { onDelete: "cascade" }),
    bookId: uuid("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.collectionId, t.bookId] }), index("collection_books_book_id_idx").on(t.bookId)],
);
