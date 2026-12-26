"use client";

import {
  BookCheck,
  BookMarked,
  BookOpen,
  BookX,
  HandHeart,
  Heart,
  House,
  PackageOpen,
  Pencil,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { useOfflineGuard } from "@/components/offline/offline-guard";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { ownerships, readingStatuses, type Book, type Loan, type Ownership, type ReadingStatus } from "@/shared/books";

import { useUpdateBook } from "./book-queries";
import { LendBookDialog, useLendDialog } from "./lend-book-dialog";
import { useFormatLoanDay } from "./loan-dates";

const readingStatusIcons: Record<ReadingStatus, LucideIcon> = {
  pending: BookMarked,
  reading: BookOpen,
  read: BookCheck,
  abandoned: BookX,
};

const ownershipIcons: Record<Ownership, LucideIcon> = { wanted: Heart, owned: House, lent: HandHeart, sold: PackageOpen };

/** Changes a book's reading status in two taps, without the full form. Not for a wanted book, which has none. */
export function ReadingStatusSelect({ book }: { book: Book }) {
  const t = useTranslations("BookStatus");
  const updateBook = useUpdateBook(book);
  const guard = useOfflineGuard();
  if (!book.readingStatus) return null;

  return (
    <div>
      <Select
        variant="quiet"
        icon={readingStatusIcons[book.readingStatus]}
        className="w-full"
        aria-label={t("readingStatusOf", { title: book.title })}
        options={readingStatuses.map((value) => ({ value, label: t(`readingStatuses.${value}`) }))}
        value={book.readingStatus}
        marked={updateBook.isSuccess}
        {...guard(updateBook.isPending)}
        onChange={(readingStatus) => updateBook.mutate({ readingStatus })}
      />
      {updateBook.isError && <SaveError />}
    </div>
  );
}

/**
 * Changes whether the user has the book. Choosing "lent" asks to whom first.
 * The backend applies the rest of the rules (a wanted book has no reading
 * status, leaving the wish list makes it pending…).
 */
export function OwnershipSelect({ book, showBorrower = false }: { book: Book; showBorrower?: boolean }) {
  const t = useTranslations("BookStatus");
  const formatLoanDay = useFormatLoanDay();
  const updateBook = useUpdateBook(book);
  const lend = useLendDialog(updateBook, (loan) => ({ ownership: "lent", loan }));
  const guard = useOfflineGuard();
  const { loan } = book;

  return (
    <div>
      <Select
        variant="quiet"
        icon={ownershipIcons[book.ownership]}
        className="w-full"
        aria-label={t("ownershipOf", { title: book.title })}
        title={loan ? t("loan", { name: loan.to, since: formatLoanDay(loan.since) }) : undefined}
        options={ownerships.map((value) => ({ value, label: t(`ownerships.${value}`) }))}
        value={book.ownership}
        shown={showBorrower && loan ? t("lentTo", { name: loan.to }) : undefined}
        {...guard(updateBook.isPending)}
        onChange={(ownership) => {
          // The select stays on the current value until the loan is saved.
          if (ownership === "lent") lend.show();
          else updateBook.mutate({ ownership });
        }}
      />
      {lend.failed && <SaveError />}
      <LendBookDialog title={book.title} {...lend.dialog} />
    </div>
  );
}

function SaveError() {
  const t = useTranslations("BookStatus");
  return (
    <p role="alert" className="text-sm font-medium text-destructive">
      {t("saveError")}
    </p>
  );
}

/**
 * Who has a lent book since when, with its own two actions: mark the book
 * returned (back in my library) and correct the loan (to whom, since when).
 */
export function LoanLine({ book }: { book: Pick<Book, "id" | "title"> & { loan: Loan } }) {
  const t = useTranslations("BookStatus");
  const formatLoanDay = useFormatLoanDay();
  const updateBook = useUpdateBook(book);
  const correct = useLendDialog(updateBook, (loan) => ({ loan }));
  const guard = useOfflineGuard();

  return (
    <div className="flex flex-col gap-2">
      <p className="line-clamp-2 text-pretty break-words">
        {t("loan", { name: book.loan.to, since: formatLoanDay(book.loan.since) })}
      </p>
      <div className="flex flex-wrap gap-1">
        <Button
          variant="outline"
          size="touch"
          className="px-2.5 text-sm"
          {...guard(updateBook.isPending)}
          aria-label={t("returnLabel", { title: book.title })}
          onClick={() => updateBook.mutate({ ownership: "owned" })}
        >
          <Undo2 aria-hidden />
          {t("return")}
        </Button>
        <Button
          variant="ghost"
          size="touch"
          className="px-2.5 text-sm text-primary"
          {...guard(updateBook.isPending)}
          aria-label={t("editLoanLabel", { title: book.title })}
          onClick={correct.show}
        >
          <Pencil aria-hidden />
          {t("editLoan")}
        </Button>
      </div>
      {correct.failed && <SaveError />}
      <LendBookDialog title={book.title} loan={book.loan} {...correct.dialog} />
    </div>
  );
}
