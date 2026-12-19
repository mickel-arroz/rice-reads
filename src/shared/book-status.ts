import type { Book, BookChanges, Loan, LoanInput } from "./books";

// The domain rules tying a book's reading status, ownership and loan together.
// Pure, so the backend applies them and tests pin them without a database.

/** The three linked fields of a book. */
export type BookStatus = Pick<Book, "readingStatus" | "ownership" | "loan">;

/** What a client may ask to change; a missing field means "keep it". */
export type StatusChange = Pick<BookChanges, "readingStatus" | "ownership" | "loan">;

/** Why a change was rejected. */
export type StatusViolation =
  /** A wanted book has no reading status. */
  | "wantedHasNoReadingStatus"
  /** Any book that isn't wanted has one. */
  | "readingStatusRequired"
  /** A lent book needs to whom. */
  | "loanRequired"
  /** Only a lent book has a loan. */
  | "loanOnlyWhenLent";

export type StatusChangeResult = { ok: true; status: BookStatus } | { ok: false; violation: StatusViolation };

/** The status of a book added without saying otherwise. */
export const initialStatus: BookStatus = { readingStatus: "pending", ownership: "owned", loan: null };

/**
 * The status after applying `change` to `current`, or the rule it breaks:
 * - a wanted book has no reading status;
 * - leaving the wish list leaves the book pending, unless a status is sent;
 * - a lent book needs to whom; since when is `today` (a `YYYY-MM-DD` date) by default;
 * - leaving lent (returning, selling…) clears the loan, and nothing else.
 */
export function applyStatusChange(current: BookStatus, change: StatusChange, today: string): StatusChangeResult {
  const ownership = change.ownership ?? current.ownership;

  if (ownership === "wanted") {
    if (change.readingStatus) return fail("wantedHasNoReadingStatus");
    if (change.loan) return fail("loanOnlyWhenLent");
    return ok({ readingStatus: null, ownership, loan: null });
  }

  if (change.readingStatus === null) return fail("readingStatusRequired");
  const readingStatus = change.readingStatus ?? current.readingStatus ?? "pending";

  if (ownership !== "lent") {
    if (change.loan) return fail("loanOnlyWhenLent");
    return ok({ readingStatus, ownership, loan: null });
  }

  const loan = change.loan === undefined ? current.loan : lendTo(change.loan, current.loan, today);
  if (!loan) return fail("loanRequired");
  return ok({ readingStatus, ownership, loan });
}

/** The new loan; a correction of who has the book keeps since when it's out. */
function lendTo(input: LoanInput | null, current: Loan | null, today: string): Loan | null {
  if (!input) return null;
  return { to: input.to, since: input.since ?? current?.since ?? today };
}

const ok = (status: BookStatus): StatusChangeResult => ({ ok: true, status });
const fail = (violation: StatusViolation): StatusChangeResult => ({ ok: false, violation });
