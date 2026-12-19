import { z } from "zod";

import { categoryCodes, type CategoryCode } from "./categories";

// The book contract shared by the backend, the BFF and the forms: what a client
// may send (validated with these schemas on both sides) and what it gets back.

export const readingStatuses = ["pending", "reading", "read", "abandoned"] as const;
export type ReadingStatus = (typeof readingStatuses)[number];

export const ownerships = ["wanted", "owned", "lent", "sold"] as const;
export type Ownership = (typeof ownerships)[number];

/** Maximum lengths of a book's text fields, after trimming. */
export const bookLimits = { title: 200, author: 150, description: 2000 } as const;

const requiredText = (max: number) => z.string().trim().min(1).max(max);

/** The fields a client sends to add a book. Unknown keys are dropped. */
export const newBookSchema = z.object({
  title: requiredText(bookLimits.title),
  author: requiredText(bookLimits.author),
  /** Blank or null means no description. */
  description: z
    .string()
    .trim()
    .max(bookLimits.description)
    .nullish()
    .transform((value) => (value === undefined ? undefined : value || null)),
  /** Thema codes; duplicates are ignored, an unknown code is invalid. */
  categories: z
    .array(z.enum(categoryCodes))
    .max(categoryCodes.length)
    .optional()
    .transform((codes) => (codes ? [...new Set(codes)] : undefined)),
});
export type NewBook = z.output<typeof newBookSchema>;
export type NewBookInput = z.input<typeof newBookSchema>;

/** The fields a client sends to edit a book: any subset of a new book's. */
export const bookChangesSchema = newBookSchema.partial();
export type BookChanges = z.output<typeof bookChangesSchema>;

/** Who has a lent book and since when (a `YYYY-MM-DD` date). */
export type Loan = { to: string; since: string };

/** A book as the BFF returns it. Dates are ISO strings. */
export type Book = {
  id: string;
  title: string;
  author: string;
  description: string | null;
  /** Sorted by code. */
  categories: CategoryCode[];
  /** Null for a wanted book. */
  readingStatus: ReadingStatus | null;
  ownership: Ownership;
  /** Set only while the book is lent. */
  loan: Loan | null;
  coverUrl: string | null;
  createdAt: string;
  updatedAt: string;
};
