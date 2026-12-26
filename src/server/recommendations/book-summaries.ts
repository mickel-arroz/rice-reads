import "server-only";

import { and, eq, isNull, lt, or } from "drizzle-orm";

import type { Locale } from "@/i18n/locale";
import type { Db } from "@/server/db/client";
import { books } from "@/server/db/schema";
import { staleBefore } from "@/server/library/ai-claim";
import type { Library, NotFound } from "@/server/library/library";
import { ownBook } from "@/server/library/scope";
import type { Book } from "@/shared/books";
import { failure, type Outcome } from "@/shared/outcome";
import { aiTextLimits } from "@/shared/recommendations";
import { singleParagraph } from "@/shared/text";

import { askProvider, type RecommendationFailure, type RecommendationProvider } from "./provider";

/** Why a book has no Resumen IA: the AI failed, or doesn't know the book. */
export type SummaryFailure = RecommendationFailure | "unknown-book";

/** The Resumen IA of a book: written once by the AI and stored with it. */
export type BookSummaries = {
  /**
   * Writes the book's summary in `locale` and returns the book with it. A book
   * that already has one, or whose summary is being written, comes back as it
   * is, without asking the AI again.
   */
  summarize(userId: string, bookId: string, locale: Locale): Promise<Outcome<Book, NotFound | SummaryFailure>>;
};

export function createBookSummaries({
  db,
  library,
  provider,
}: {
  db: Db;
  library: Library;
  provider: RecommendationProvider;
}): BookSummaries {
  return {
    async summarize(userId, bookId, locale) {
      const scope = ownBook(userId, bookId);
      if (!scope) return failure("not-found");
      // Claiming the question in one statement: two tabs can't both spend quota.
      const askedAt = new Date();
      const [claimed] = await db
        .update(books)
        .set({ summaryRequestedAt: askedAt })
        .where(
          and(
            scope,
            isNull(books.summary),
            or(isNull(books.summaryRequestedAt), lt(books.summaryRequestedAt, staleBefore())),
          ),
        )
        .returning({ title: books.title, author: books.author });
      if (!claimed) return library.getBook(userId, bookId);

      // Until this question is settled, or replaced by a newer one (another title).
      const mine = and(scope, eq(books.summaryRequestedAt, askedAt));
      let summary: string | null = null;
      try {
        const answer = await askProvider(() => provider.summarize({ ...claimed, locale }));
        if (!answer.ok) return answer;
        summary = answer.value && singleParagraph(answer.value, aiTextLimits.summary);
      } finally {
        await db.update(books).set({ summary, summaryRequestedAt: null }).where(mine);
      }
      return summary === null ? failure("unknown-book") : library.getBook(userId, bookId);
    },
  };
}
