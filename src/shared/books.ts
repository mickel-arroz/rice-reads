import { z } from "zod";

import { categoryCodes, type CategoryCode } from "./categories";

// The book contract shared by the backend, the BFF and the forms: what a client
// may send (validated with these schemas on both sides) and what it gets back.

export const readingStatuses = ["pending", "reading", "read", "abandoned"] as const;
export type ReadingStatus = (typeof readingStatuses)[number];

export const ownerships = ["wanted", "owned", "lent", "sold"] as const;
export type Ownership = (typeof ownerships)[number];

/** Maximum lengths of a book's text fields, after trimming. */
export const bookLimits = { title: 200, author: 150, description: 2000, lentTo: 100 } as const;

const requiredText = (max: number) => z.string().trim().min(1).max(max);

/** A loan as a client sends it: to whom, and since when (`YYYY-MM-DD`, today if missing). */
export const loanInputSchema = z.object({
  to: requiredText(bookLimits.lentTo),
  since: z.iso.date().optional(),
});
export type LoanInput = z.output<typeof loanInputSchema>;

/** Why a loan's name is refused (a `BookStatus` message key), by `loanInputSchema`'s own rule. */
export type LoanToError = "lendToRequired" | "lendToTooLong";

/** What is wrong with `to` as the name of a loan, or `null` if it is valid. */
export function loanToError(to: string): LoanToError | null {
  const parsed = loanInputSchema.shape.to.safeParse(to);
  if (parsed.success) return null;
  return parsed.error.issues.some((issue) => issue.code === "too_big") ? "lendToTooLong" : "lendToRequired";
}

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
  /**
   * The status fields; a missing one keeps its value (on a new book: pending,
   * in my library, no loan). The backend checks how they combine with
   * `applyStatusChange` (see `book-status.ts`) and rejects what breaks a rule.
   */
  readingStatus: z.enum(readingStatuses).nullable().optional(),
  ownership: z.enum(ownerships).optional(),
  loan: loanInputSchema.nullable().optional(),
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

/** The most books one batch (`limit`) can ask for. */
export const maxBookPageSize = 100;

/** Which part of a list a client asks for: up to `limit` books (all by default) after `cursor`. */
export const bookPageRequestSchema = z.object({
  limit: z.coerce.number().int().min(1).max(maxBookPageSize).optional(),
  /** The `nextCursor` of the previous batch, as it came. */
  cursor: z.string().min(1).max(4000).optional(),
});
export type BookPageRequest = z.output<typeof bookPageRequestSchema>;

/** A batch of a user's books, with the totals the batch alone can't tell. */
export type BookPage = {
  books: Book[];
  /** How many books match the search and filters, in every batch. */
  total: number;
  /** How many books the user has, whatever the filters. */
  libraryTotal: number;
  /** Asks for the next batch; null on the last one. */
  nextCursor: string | null;
};
