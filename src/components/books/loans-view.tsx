"use client";

import { useQuery } from "@tanstack/react-query";
import { HandHeart } from "lucide-react";
import { useTranslations } from "next-intl";

import { EmptyState } from "@/components/layout/empty-state";
import { QueryView } from "@/components/layout/query-view";
import type { Book, Loan } from "@/shared/books";

import { BookCover } from "./book-cover";
import { BookLink } from "./book-link";
import { booksQuery } from "./book-queries";
import { LoanLine } from "./book-status-controls";

/** The lent books, the longest out first: just a filter and an order of the library. */
const lentBooks = booksQuery({ ownerships: ["lent"], sort: "lent" });

/** The user's lent books with who has each one and since when, and a way to correct or end each loan. */
export function LoansView() {
  const t = useTranslations("Loans");
  const query = useQuery(lentBooks);

  return (
    <QueryView query={query} loading={t("loading")} error={t("loadError")} retry={t("retry")}>
      {(books) => {
        const loans = books.filter((book): book is Book & { loan: Loan } => book.loan !== null);
        if (loans.length === 0) return <NoLoans />;
        return (
          <section className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">{t("count", { count: loans.length })}</p>
            <ul className="grid gap-x-10 border-b lg:grid-cols-2">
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
    <article className="flex h-full gap-4 border-t py-5">
      <BookCover book={book} className="w-16 shrink-0 self-start" />
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-heading text-lg leading-tight font-semibold tracking-tight">
            <BookLink
              id={book.id}
              className="rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {book.title}
            </BookLink>
          </h2>
          <p className="truncate text-sm text-muted-foreground italic">{book.author}</p>
        </div>
        <LoanLine book={book} />
      </div>
    </article>
  );
}

function NoLoans() {
  const t = useTranslations("Loans");
  return <EmptyState icon={HandHeart} title={t("emptyTitle")} body={t("emptyBody")} />;
}
