import "server-only";

import { and, eq, inArray, lt, or } from "drizzle-orm";

import type { Locale } from "@/i18n/locale";
import type { Db } from "@/server/db/client";
import { nextReads } from "@/server/db/schema";
import { isBeingAsked, staleBefore } from "@/server/library/ai-claim";
import type { Library, NotFound } from "@/server/library/library";
import type { Book } from "@/shared/books";
import { failure, success, type Outcome } from "@/shared/outcome";
import { aiTextLimits, type NextRead, type SuggestedBook } from "@/shared/recommendations";
import { normalizeText, singleParagraph } from "@/shared/text";

import { askProvider, type NextReadChoice, type RecommendationProvider } from "./provider";
import type { CoverFinder } from "./cover-finder";
import { asReadBook } from "./recommendations";

/**
 * What to read after the last finished book. `Library.updateBook` requests it
 * when a book is marked as read; the AI is asked at most once per request.
 */
export type NextReads = {
  /** The user's current next read, without ever asking the AI; null if there is none. */
  current(userId: string): Promise<NextRead | null>;
  /**
   * Answers a pending request with the AI, in `locale`, and returns the
   * result (`failed` if the AI couldn't: calling again retries). Without a
   * pending request it is just `current`.
   */
  choose(userId: string, locale: Locale): Promise<NextRead | null>;
  /**
   * Adds the suggested book to the library as wanted, with the Portada found
   * for it (without one if it can't be fetched), and returns it. Adding it
   * twice returns the same book; `not-found` if nothing is suggested.
   */
  addSuggestion(userId: string): Promise<Outcome<Book, NotFound>>;
};

// Keep the prompt (and the AI quota) bounded for large libraries.
const maxHistory = 80;
const maxCandidates = 200;
const maxExcludedTitles = 300;

const isWanted = ({ ownership }: Book) => ownership === "wanted";
/** At home and unread: the user could start it now. */
const isOnHand = ({ readingStatus, ownership }: Book) => ownership === "owned" && readingStatus === "pending";

/** What to choose from: the unread books at hand; if there are none, the wanted ones. */
function candidatesOf(books: Book[]): Book[] {
  const onHand = books.filter(isOnHand);
  return (onHand.length > 0 ? onHand : books.filter(isWanted)).slice(0, maxCandidates);
}

const idAndTitle = ({ id, title }: Book) => ({ id, title });

export function createNextReads({
  db,
  libraryOn,
  provider,
  coverFinder,
}: {
  db: Db;
  /** The library over a connection, so adding a book can join a transaction. */
  libraryOn: (db: Db) => Library;
  provider: RecommendationProvider;
  coverFinder: CoverFinder;
}): NextReads {
  const library = libraryOn(db);

  async function current(userId: string): Promise<NextRead | null> {
    const [row] = await db.select().from(nextReads).where(eq(nextReads.userId, userId));
    if (!row) return null;
    const [finishedBook, reading] = await Promise.all([
      library.getBook(userId, row.finishedBookId),
      library.listBooks(userId, { readingStatuses: ["reading"] }),
    ]);
    if (!finishedBook.ok) return null;
    const after = { finished: idAndTitle(finishedBook.value), reading: reading.map(idAndTitle) };

    if (row.status === "thinking") return { ...after, status: isBeingAsked(row.askedAt) ? "thinking" : "failed" };
    if (row.status !== "ready") return { ...after, status: row.status };

    const book = await chosenBook(userId, row);
    // Started, read, sold or given up since: it is no longer what comes next.
    if (book && !isOnHand(book) && !isWanted(book)) return null;
    // The synopsis of a book from outside stays in the text once it is added: the user reads the same words.
    const about = [row.suggestion?.synopsis, row.reason].filter(Boolean).join(" ");
    return { ...after, status: "ready", about, book, suggestion: book ? null : row.suggestion };
  }

  /** The chosen book as it is now in the library; a suggestion may have been added since. */
  async function chosenBook(
    userId: string,
    { bookId, suggestion }: { bookId: string | null; suggestion: SuggestedBook | null },
    from = library,
  ) {
    if (bookId) {
      const book = await from.getBook(userId, bookId);
      return book.ok ? book.value : null;
    }
    if (!suggestion) return null;
    const found = await from.listBooks(userId, { q: suggestion.title });
    return found.find((book) => normalizeText(book.title) === normalizeText(suggestion.title)) ?? null;
  }

  /** The columns that store the AI's choice, or null if it chose what it was told not to. */
  async function settle(choice: NextReadChoice, candidates: Book[], books: Book[]) {
    const status = "ready" as const;
    if ("candidate" in choice) {
      return { status, reason: singleParagraph(choice.reason, aiTextLimits.nextRead), bookId: candidates[choice.candidate].id };
    }
    const { book } = choice;
    if (books.some(({ title }) => normalizeText(title) === normalizeText(book.title))) return null;
    return {
      status,
      reason: singleParagraph(choice.reason, aiTextLimits.nextReadReason),
      suggestion: {
        ...book,
        synopsis: singleParagraph(book.synopsis, aiTextLimits.nextReadSynopsis),
        coverUrl: await coverFinder.find(book),
      },
    };
  }

  return {
    current,

    async addSuggestion(userId) {
      // The row stays locked while the book is added, so a double tap adds one.
      const added = await db.transaction(async (tx) => {
        const txLibrary = libraryOn(tx);
        const [row] = await tx.select().from(nextReads).where(eq(nextReads.userId, userId)).for("update");
        const existing = row && (await chosenBook(userId, row, txLibrary));
        if (existing) return { book: existing, coverUrl: null };
        if (!row?.suggestion) return null;
        const { title, author, coverUrl } = row.suggestion;
        const book = await txLibrary.addBook(userId, { title, author, ownership: "wanted" });
        return book.ok ? { book: book.value, coverUrl } : null;
      });
      if (!added) return failure("not-found");
      const image = added.coverUrl && (await coverFinder.download(added.coverUrl));
      const covered = image && (await library.setCover(userId, added.book.id, image));
      return success(covered && covered.ok ? covered.value : added.book);
    },

    async choose(userId, locale) {
      // Claiming the request in one statement: two tabs can't both spend quota.
      const askedAt = new Date();
      const [claimed] = await db
        .update(nextReads)
        .set({ status: "thinking", askedAt })
        .where(
          and(
            eq(nextReads.userId, userId),
            or(
              inArray(nextReads.status, ["requested", "failed"]),
              and(eq(nextReads.status, "thinking"), lt(nextReads.askedAt, staleBefore())),
            ),
          ),
        )
        .returning();
      if (!claimed) return current(userId);

      let result: Partial<typeof nextReads.$inferInsert> = { status: "failed" };
      try {
        const books = await library.listBooks(userId);
        const finished = books.find((book) => book.id === claimed.finishedBookId);
        if (!finished) return null;
        const candidates = candidatesOf(books);
        const answer = await askProvider(() =>
          provider.chooseNext({
            finished: asReadBook(finished),
            history: books
              .filter((book) => book !== finished && (book.readingStatus === "read" || book.readingStatus === "abandoned"))
              // What the user thought says more than what they read.
              .toSorted((a, b) => Number(Boolean(b.rating)) - Number(Boolean(a.rating)))
              .slice(0, maxHistory)
              .map((book) => ({ ...asReadBook(book), abandoned: book.readingStatus === "abandoned" })),
            reading: books
              .filter((book) => book.readingStatus === "reading")
              .map(({ title, author }) => ({ title, author })),
            candidates: candidates.map(({ title, author }) => ({ title, author })),
            excludeTitles: books.map((book) => book.title).slice(0, maxExcludedTitles),
            locale,
          }),
        );
        if (answer.ok) result = (await settle(answer.value, candidates, books)) ?? result;
      } finally {
        // Unless another book was finished meanwhile: that request is a newer one.
        await db
          .update(nextReads)
          .set(result)
          .where(and(eq(nextReads.userId, userId), eq(nextReads.askedAt, askedAt)));
      }
      return current(userId);
    },
  };
}
