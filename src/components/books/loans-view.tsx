"use client";

import { useQuery } from "@tanstack/react-query";
import { HandHeart } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import type { Book } from "@/shared/books";

import { BookCover } from "./book-cover";
import { loansQuery, useUpdateBook } from "./book-queries";
import { LoanLine } from "./book-status-controls";

/** The user's lent books with who has each one and since when, and a way to mark it returned. */
export function LoansView() {
  const t = useTranslations("Loans");
  const { data: books, isPending, isError, refetch } = useQuery(loansQuery());

  if (isPending) {
    return (
      <p role="status" className="text-muted-foreground">
        {t("loading")}
      </p>
    );
  }
  if (isError) {
    return (
      <div role="alert" className="flex flex-col items-start gap-3">
        <p>{t("loadError")}</p>
        <Button variant="outline" size="touch" onClick={() => refetch()}>
          {t("retry")}
        </Button>
      </div>
    );
  }
  if (books.length === 0) return <NoLoans />;

  return (
    <section className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{t("count", { count: books.length })}</p>
      <ul className="grid gap-3 lg:grid-cols-2">
        {books.map((book) => (
          <li key={book.id}>
            <LoanCard book={book} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function LoanCard({ book }: { book: Book }) {
  const t = useTranslations("BookStatus");
  const updateBook = useUpdateBook(book.id);
  if (!book.loan) return null;

  return (
    <article className="flex gap-3 rounded-xl border bg-card p-3 text-card-foreground">
      <BookCover book={book} className="w-12 shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div>
          <h2 className="font-heading leading-snug font-semibold">
            <Link href={`/library/${book.id}`} className="underline-offset-4 hover:underline">
              {book.title}
            </Link>
          </h2>
          <p className="truncate text-sm text-muted-foreground">{book.author}</p>
        </div>
        <LoanLine
          book={book}
          loan={book.loan}
          disabled={updateBook.isPending}
          onReturn={() => updateBook.mutate({ ownership: "owned" })}
        />
        {updateBook.isError && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {t("saveError")}
          </p>
        )}
      </div>
    </article>
  );
}

function NoLoans() {
  const t = useTranslations("Loans");
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed px-6 py-12 text-center">
      <div className="flex size-14 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <HandHeart aria-hidden className="size-7" />
      </div>
      <h2 className="font-heading text-xl font-semibold">{t("emptyTitle")}</h2>
      <p className="max-w-sm text-muted-foreground">{t("emptyBody")}</p>
    </div>
  );
}
