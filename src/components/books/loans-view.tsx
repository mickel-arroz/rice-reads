"use client";

import { useQuery } from "@tanstack/react-query";
import { HandHeart } from "lucide-react";
import { useTranslations } from "next-intl";

import { EmptyState } from "@/components/layout/empty-state";
import { QueryView } from "@/components/layout/query-view";
import { Skeleton } from "@/components/ui/skeleton";
import { textLink } from "@/components/ui/text-link";
import type { Book, Loan } from "@/shared/books";

import { bookCardClass, bookGridClass } from "./book-card";
import { BookCover } from "./book-cover";
import { BookLink } from "./book-link";
import { booksQuery } from "./book-queries";
import { LoanLine } from "./book-status-controls";

/** The lent books, the longest out first: just a filter and an order of the library. */
const lentBooks = booksQuery({ ownerships: ["lent"], sort: "lent" });

const listClass = `${bookGridClass} sm:grid-cols-2 xl:grid-cols-3`;

/** The user's lent books with who has each one and since when, and a way to correct or end each loan. */
export function LoansView() {
  const t = useTranslations("Loans");
  const query = useQuery(lentBooks);

  return (
    <QueryView query={query} loading={t("loading")} skeleton={<LoansSkeleton />} error={t("loadError")} retry={t("retry")}>
      {(books) => {
        const loans = books.filter((book): book is Book & { loan: Loan } => book.loan !== null);
        if (loans.length === 0) return <NoLoans />;
        return (
          <section className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">{t("count", { count: loans.length })}</p>
            <ul className={listClass}>
              {loans.map((book) => (
                <li key={book.id}>
                  <LoanCard book={book} />
                </li>
              ))}
            </ul>
          </section>
        );
      }}
    </QueryView>
  );
}

function LoanCard({ book }: { book: Book & { loan: Loan } }) {
  return (
    <article className={bookCardClass}>
      <BookCover book={book} className="w-30 shrink-0 self-start" />
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 title={book.title} className="line-clamp-2 font-heading text-lg leading-6 font-semibold tracking-tight">
            <BookLink id={book.id} className={textLink()}>
              {book.title}
            </BookLink>
          </h2>
          <p className="truncate text-sm text-muted-foreground italic">{book.author}</p>
        </div>
        <div className="mt-auto">
          <LoanLine book={book} />
        </div>
      </div>
    </article>
  );
}

export function LoansSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <Skeleton className="h-4 w-32" />
      <div className={listClass}>
        {[0, 90, 180, 270].map((delay) => (
          <div key={delay} className={bookCardClass}>
            <Skeleton delay={delay} className="aspect-2/3 w-30 shrink-0 self-start rounded-cover" />
            <div className="flex flex-1 flex-col gap-2.5 pt-1">
              <Skeleton delay={delay} className="h-5 w-4/5" />
              <Skeleton delay={delay} className="h-4 w-1/2" />
              <Skeleton delay={delay} className="mt-auto h-4 w-3/4" />
              <Skeleton delay={delay} className="h-11 w-28 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function NoLoans() {
  const t = useTranslations("Loans");
  return <EmptyState icon={HandHeart} title={t("emptyTitle")} body={t("emptyBody")} />;
}
