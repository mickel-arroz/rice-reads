import { z } from "zod";

// The book contract shared by the backend, the BFF and the forms: what a client
// may send (validated with these schemas on both sides) and what it gets back.

export const readingStatuses = ["pending", "reading", "read", "abandoned"] as const;
export type ReadingStatus = (typeof readingStatuses)[number];

/** `sold` is any book the user no longer has: sold, given away or lost. */
export const ownerships = ["wanted", "owned", "lent", "sold"] as const;
export type Ownership = (typeof ownerships)[number];

/** Maximum lengths of a book's text fields, after trimming. */
export const bookLimits = { title: 200, author: 150, lentTo: 100, ratingComment: 1000 } as const;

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

/** The stars a finished book can get: from half a star to five, by halves. */
export const starValues = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5] as const;
export type Stars = (typeof starValues)[number];

/** The user's rating of a finished book and, if they want, why. */
export const ratingSchema = z.object({
  stars: z.literal(starValues),
  /** Blank or null means no comment. */
  comment: z
    .string()
    .trim()
    .max(bookLimits.ratingComment)
    .nullish()
    .transform((value) => value || null),
});
export type Rating = z.output<typeof ratingSchema>;

/** Whether a book can be rated: only one the user finished or gave up on. */
export function canBeRated(readingStatus: ReadingStatus | null): boolean {
  return readingStatus === "read" || readingStatus === "abandoned";
}

/** The fields a client sends to edit a book: any subset of a new book's, and its rating (null removes it). */
export const bookChangesSchema = newBookSchema.partial().extend({ rating: ratingSchema.nullable().optional() });
export type BookChanges = z.output<typeof bookChangesSchema>;

/** Who has a lent book and since when (a `YYYY-MM-DD` date). */
export type Loan = { to: string; since: string };

/** A book as the BFF returns it. Dates are ISO strings. */
export type Book = {
  id: string;
  title: string;
  author: string;
  /** Null for a wanted book. */
  readingStatus: ReadingStatus | null;
  ownership: Ownership;
  /** Set only while the book is lent. */
  loan: Loan | null;
  coverUrl: string | null;
  /** The Resumen IA: one short paragraph the AI writes. Null until it has. */
  summary: string | null;
  /** The AI is writing the summary right now. */
  summaryPending: boolean;
  /** Null unless the book is read or abandoned and the user rated it. */
  rating: Rating | null;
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
