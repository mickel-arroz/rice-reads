"use client";

import { HandHeart, Undo2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { useOfflineGuard } from "@/components/offline/offline-guard";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { ownerships, readingStatuses, type Book, type BookChanges, type Ownership, type ReadingStatus } from "@/shared/books";

import { useUpdateBook } from "./book-queries";
import { LendBookDialog } from "./lend-book-dialog";
import { useFormatLoanDay } from "./loan-dates";

/**
 * Changes a book's reading status and ownership in one or two taps, without
 * the full form. Choosing "lent" asks to whom first; a lent book shows who has
 * it and a "returned" button. The backend applies the rest of the rules (a
 * wanted book has no reading status, leaving the wish list makes it pending…).
 */
export function BookStatusControls({ book, compact = false }: { book: Book; compact?: boolean }) {
  const t = useTranslations("BookStatus");
  const updateBook = useUpdateBook(book.id);
  const [lending, setLending] = useState(false);
  const { offline, offlineProps } = useOfflineGuard();
  const busy = updateBook.isPending || offline;

  const change = (changes: BookChanges) => updateBook.mutate(changes);

  return (
    <div className="flex flex-col gap-2">
      {/* In a list row (`compact`) both selects share the row, each as wide as its value. */}
      <div className="flex flex-wrap gap-2">
        {book.readingStatus && (
          <NativeSelect
            size="touch"
            className={cn(compact && "min-w-0 flex-auto")}
            aria-label={t("readingStatusOf", { title: book.title })}
            value={book.readingStatus}
            disabled={busy}
            {...offlineProps}
            onChange={(event) => change({ readingStatus: event.target.value as ReadingStatus })}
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
          className={cn(compact && "min-w-0 flex-auto")}
          aria-label={t("ownershipOf", { title: book.title })}
          value={book.ownership}
          disabled={busy}
          {...offlineProps}
          onChange={(event) => {
            const ownership = event.target.value as Ownership;
            // The select stays on the current value until the loan is saved.
            if (ownership === "lent") setLending(true);
            else change({ ownership });
          }}
        >
          {ownerships.map((ownership) => (
            <NativeSelectOption key={ownership} value={ownership}>
              {t(`ownerships.${ownership}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>

      {book.loan && (
        <LoanLine book={book} loan={book.loan} disabled={busy} onReturn={() => change({ ownership: "owned" })} />
      )}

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

/** Who has a lent book since when, and the button to mark it returned. */
export function LoanLine({
  book,
  loan,
  disabled,
  onReturn,
}: {
  book: Pick<Book, "title">;
  loan: NonNullable<Book["loan"]>;
  disabled: boolean;
  onReturn: () => void;
}) {
  const t = useTranslations("BookStatus");
  const formatLoanDay = useFormatLoanDay();
  const { offline, offlineProps } = useOfflineGuard();
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-l-2 border-accent-foreground/60 pl-3 text-sm text-accent-foreground">
      <p className="flex items-center gap-2 font-medium">
        <HandHeart aria-hidden className="size-4 shrink-0" />
        {t("loan", { name: loan.to, since: formatLoanDay(loan.since) })}
      </p>
      <Button
        variant="ghost"
        size="touch"
        className="-mr-2 px-3 text-primary"
        disabled={disabled || offline}
        {...offlineProps}
        aria-label={t("returnLabel", { title: book.title })}
        onClick={onReturn}
      >
        <Undo2 aria-hidden />
        {t("return")}
      </Button>
    </div>
  );
}
