"use client";

import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";

import { useOfflineGuard } from "@/components/offline/offline-guard";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { bookLimits, loanToError, type BookChanges, type Loan, type LoanInput, type LoanToError } from "@/shared/books";

import type { useUpdateBook } from "./book-queries";
import { localToday } from "./loan-dates";

/**
 * Wires a `LendBookDialog` to a book's update: `show` opens it on a clean
 * slate, a saved loan (sent as `changes(loan)`) closes it, and `failed` says
 * whether the update failed while the dialog, which shows its own error, is closed.
 */
export function useLendDialog(
  updateBook: ReturnType<typeof useUpdateBook>,
  changes: (loan: LoanInput) => BookChanges,
) {
  const [open, setOpen] = useState(false);
  return {
    show: () => {
      updateBook.reset();
      setOpen(true);
    },
    failed: updateBook.isError && !open,
    /** Spread on the `LendBookDialog`. */
    dialog: {
      open,
      onOpenChange: setOpen,
      onLend: async (loan: LoanInput) => {
        await updateBook.mutateAsync(changes(loan));
        setOpen(false);
      },
    },
  };
}

/**
 * Asks to whom a book is lent and since when: a new loan starts blank and
 * today; correcting one (`loan`) starts from it. `onLend` receives the
 * validated loan and should throw if saving fails; the dialog then shows a
 * generic error and keeps what the user typed.
 */
export function LendBookDialog({
  title,
  loan,
  open,
  onOpenChange,
  onLend,
}: {
  title: string;
  /** The loan being corrected; none to lend the book. */
  loan?: Loan;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onLend: (loan: LoanInput) => Promise<void>;
}) {
  const t = useTranslations("BookStatus");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{loan ? t("editLoanTitle", { title }) : t("lendTitle", { title })}</DialogTitle>
          <DialogDescription>{loan ? t("editLoanBody") : t("lendBody")}</DialogDescription>
        </DialogHeader>
        {/* Mounted only while open, so every opening starts from the saved loan (or a blank one). */}
        {open && <LendForm loan={loan} onLend={onLend} />}
      </DialogContent>
    </Dialog>
  );
}

type FormError = LoanToError | "saveFailed";

function LendForm({ loan, onLend }: { loan?: Loan; onLend: (loan: LoanInput) => Promise<void> }) {
  const t = useTranslations("BookStatus");
  const [to, setTo] = useState(loan?.to ?? "");
  const [since, setSince] = useState(() => loan?.since ?? localToday());
  const [error, setError] = useState<FormError | null>(null);
  const [saving, setSaving] = useState(false);
  const guard = useOfflineGuard();

  async function submit(event: FormEvent) {
    event.preventDefault();
    const nameError = loanToError(to);
    if (nameError) {
      setError(nameError);
      return;
    }
    setSaving(true);
    try {
      // The date input only holds a valid day or nothing (then today).
      await onLend({ to: to.trim(), since: since || undefined });
    } catch {
      setError("saveFailed");
      setSaving(false);
    }
  }

  const nameError = error === "lendToRequired" || error === "lendToTooLong" ? error : undefined;
  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <FormField label={t("lendTo")} error={nameError && t(nameError, { max: bookLimits.lentTo })}>
        {(field) => (
          <Input {...field} value={to} onChange={(event) => setTo(event.target.value)} autoComplete="off" autoFocus />
        )}
      </FormField>
      <FormField label={t("lendSince")}>
        {(field) => (
          <Input {...field} type="date" value={since} max={localToday()} onChange={(event) => setSince(event.target.value)} />
        )}
      </FormField>
      {error === "saveFailed" && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {t("saveError")}
        </p>
      )}
      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" size="touch" />}>{t("lendCancel")}</DialogClose>
        <Button type="submit" size="touch" {...guard(saving)}>
          {loan ? t("editLoanConfirm") : t("lendConfirm")}
        </Button>
      </DialogFooter>
    </form>
  );
}
