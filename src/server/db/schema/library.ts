import "server-only";

import { sql } from "drizzle-orm";
import { check, date, index, pgEnum, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid, numeric, jsonb } from "drizzle-orm/pg-core";

import { ownerships, readingStatuses, type Stars } from "@/shared/books";
import type { SuggestedBook } from "@/shared/recommendations";

import { users } from "./auth";

// A user's library: their books, their collections and what to read next.

export const readingStatusEnum = pgEnum("reading_status", readingStatuses);
export const ownershipEnum = pgEnum("ownership", ownerships);

export const books = pgTable(
  "books",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    author: text("author").notNull(),
    /**
     * No longer used: the Resumen IA replaced it. The column stays so the
     * texts users wrote aren't destroyed; nothing reads or writes it.
     */
    description: text("description"),
    /** The Resumen IA: written once by the AI, never by the user. */
    summary: text("summary"),
    /** When the AI was asked for the summary; null if it isn't writing it. */
    summaryRequestedAt: timestamp("summary_requested_at", { withTimezone: true }),
    /** Half a star to five, by halves, and why. Kept (but not shown) if the book goes back to unread. */
    ratingStars: numeric("rating_stars", { precision: 2, scale: 1, mode: "number" }).$type<Stars>(),
    ratingComment: text("rating_comment"),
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
    check("books_rating_stars_range", sql`${t.ratingStars} between 0.5 and 5 and ${t.ratingStars} * 2 = trunc(${t.ratingStars} * 2)`),
    check("books_rating_comment_needs_stars", sql`${t.ratingComment} is null or ${t.ratingStars} is not null`),
  ],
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

export const nextReadStatuses = ["requested", "thinking", "ready", "failed"] as const;

/**
 * What to read after a user's last finished book: one row per user, replaced
 * each time they mark a book as read. The AI's choice is `bookId` when it is
 * in the library, or `suggestion` when it isn't.
 */
export const nextReads = pgTable("next_reads", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  finishedBookId: uuid("finished_book_id")
    .notNull()
    .references(() => books.id, { onDelete: "cascade" }),
  status: text("status", { enum: nextReadStatuses }).notNull().default("requested"),
  /** When the AI was last asked. */
  askedAt: timestamp("asked_at", { withTimezone: true }),
  bookId: uuid("book_id").references(() => books.id, { onDelete: "cascade" }),
  suggestion: jsonb("suggestion").$type<SuggestedBook>(),
  reason: text("reason"),
});
