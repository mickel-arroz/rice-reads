"use client";

import { HandHeart, Pencil, Undo2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { useOfflineGuard } from "@/components/offline/offline-guard";
import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";
import { ownerships, readingStatuses, type Book, type Loan, type Ownership, type ReadingStatus } from "@/shared/books";

import { useUpdateBook } from "./book-queries";
import { LendBookDialog } from "./lend-book-dialog";
import { useFormatLoanDay } from "./loan-dates";

/**
 * Changes a book's reading status and ownership in one or two taps, without
 * the full form. Choosing "lent" asks to whom first; a lent book shows who has
 * it, with "edit" and "returned". The backend applies the rest of the rules (a
 * wanted book has no reading status, leaving the wish list makes it pending…).
 */
export function BookStatusControls({ book, compact = false }: { book: Book; compact?: boolean }) {
  const t = useTranslations("BookStatus");
  const updateBook = useUpdateBook(book.id);
  const [lending, setLending] = useState(false);
  const guard = useOfflineGuard();
  // In a list row (`compact`) both selects share the row, each as wide as its value.
  const selectClass = cn(compact && "min-w-0 flex-auto");

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {book.readingStatus && (
          <NativeSelect
            size="touch"
            className={selectClass}
            aria-label={t("readingStatusOf", { title: book.title })}
            value={book.readingStatus}
            {...guard(updateBook.isPending)}
            onChange={(event) => updateBook.mutate({ readingStatus: event.target.value as ReadingStatus })}
          >
            {readingStatuses.map((status) => (
              <NativeSelectOption key={status} value={status}>
                {t(`readingStatuses.${status}`)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        )}
        <NativeSelect
          size="touch"
          className={selectClass}
          aria-label={t("ownershipOf", { title: book.title })}
          value={book.ownership}
          {...guard(updateBook.isPending)}
          onChange={(event) => {
            const ownership = event.target.value as Ownership;
            // The select stays on the current value until the loan is saved.
            if (ownership === "lent") setLending(true);
            else updateBook.mutate({ ownership });
          }}
        >
          {ownerships.map((ownership) => (
            <NativeSelectOption key={ownership} value={ownership}>
              {t(`ownerships.${ownership}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>

      {book.loan && <LoanLine book={{ ...book, loan: book.loan }} />}

      {updateBook.isError && !lending && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {t("saveError")}
        </p>
      )}

      <LendBookDialog
        title={book.title}
        open={lending}
        onOpenChange={(open) => {
          if (open) updateBook.reset();
          setLending(open);
        }}
        onLend={async (loan) => {
          await updateBook.mutateAsync({ ownership: "lent", loan });
          setLending(false);
        }}
      />
    </div>
  );
}

/**
 * Who has a lent book since when, with its own two actions: correct the loan
 * (to whom, since when) and mark the book returned (back in my library).
 */
export function LoanLine({ book }: { book: Pick<Book, "id" | "title"> & { loan: Loan } }) {
  const t = useTranslations("BookStatus");
  const formatLoanDay = useFormatLoanDay();
  const updateBook = useUpdateBook(book.id);
  const [editing, setEditing] = useState(false);
  const guard = useOfflineGuard();

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-l-2 border-accent-foreground/60 pl-3 text-sm text-accent-foreground">
        <p className="flex items-center gap-2 font-medium">
          <HandHeart aria-hidden className="size-4 shrink-0" />
          {t("loan", { name: book.loan.to, since: formatLoanDay(book.loan.since) })}
        </p>
        <div className="-mr-2 flex">
          <Button
            variant="ghost"
            size="touch"
            className="px-3 text-primary"
            {...guard(updateBook.isPending)}
            aria-label={t("editLoanLabel", { title: book.title })}
            onClick={() => setEditing(true)}
          >
            <Pencil aria-hidden />
            {t("editLoan")}
          </Button>
          <Button
            variant="ghost"
            size="touch"
            className="px-3 text-primary"
            {...guard(updateBook.isPending)}
            aria-label={t("returnLabel", { title: book.title })}
            onClick={() => updateBook.mutate({ ownership: "owned" })}
          >
            <Undo2 aria-hidden />
            {t("return")}
          </Button>
        </div>
      </div>
      {updateBook.isError && !editing && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {t("saveError")}
        </p>
      )}
      <LendBookDialog
        title={book.title}
        loan={book.loan}
        open={editing}
        onOpenChange={(open) => {
          if (open) updateBook.reset();
          setEditing(open);
        }}
        onLend={async (loan) => {
          await updateBook.mutateAsync({ loan });
          setEditing(false);
        }}
      />
    </div>
  );
}
