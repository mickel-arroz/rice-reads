"use client";

import { useTranslations } from "next-intl";
import { useId, useState, type FormEvent } from "react";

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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { bookLimits, loanInputSchema, type LoanInput } from "@/shared/books";

import { localToday } from "./loan-dates";

/**
 * Asks to whom a book is lent and since when (today by default). `onLend`
 * receives the validated loan and should throw if saving fails; the dialog then
 * shows a generic error and keeps what the user typed.
 */
export function LendBookDialog({
  title,
  open,
  onOpenChange,
  onLend,
}: {
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onLend: (loan: LoanInput) => Promise<void>;
}) {
  const t = useTranslations("BookStatus");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{t("lendTitle", { title })}</DialogTitle>
          <DialogDescription>{t("lendBody")}</DialogDescription>
        </DialogHeader>
        {/* Mounted only while open, so every opening starts from a blank name and today. */}
        {open && <LendForm onLend={onLend} />}
      </DialogContent>
    </Dialog>
  );
}

type FormError = "toRequired" | "toTooLong" | "saveFailed";

function LendForm({ onLend }: { onLend: (loan: LoanInput) => Promise<void> }) {
  const t = useTranslations("BookStatus");
  const id = useId();
  const [to, setTo] = useState("");
  const [since, setSince] = useState(localToday);
  const [error, setError] = useState<FormError | null>(null);
  const [saving, setSaving] = useState(false);
  const { offline, offlineProps } = useOfflineGuard();

  async function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = loanInputSchema.safeParse({ to, since: since || undefined });
    if (!parsed.success) {
      setError(to.trim() ? "toTooLong" : "toRequired");
      return;
    }
    setSaving(true);
    try {
      await onLend(parsed.data);
    } catch {
      setError("saveFailed");
      setSaving(false);
    }
  }

  const nameError = error === "toRequired" || error === "toTooLong";
  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-to`}>{t("lendTo")}</Label>
        <Input
          id={`${id}-to`}
          value={to}
          onChange={(event) => setTo(event.target.value)}
          className="h-11"
          autoComplete="off"
          autoFocus
          aria-invalid={nameError || undefined}
          aria-describedby={nameError ? `${id}-error` : undefined}
        />
        {nameError && (
          <p id={`${id}-error`} className="text-sm text-destructive">
            {error === "toRequired" ? t("lendToRequired") : t("lendToTooLong", { max: bookLimits.lentTo })}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-since`}>{t("lendSince")}</Label>
        <Input
          id={`${id}-since`}
          type="date"
          value={since}
          max={localToday()}
          onChange={(event) => setSince(event.target.value)}
          className="h-11"
        />
      </div>
      {error === "saveFailed" && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {t("saveError")}
        </p>
      )}
      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" size="touch" />}>{t("lendCancel")}</DialogClose>
        <Button type="submit" size="touch" disabled={saving || offline} {...offlineProps}>
          {t("lendConfirm")}
        </Button>
      </DialogFooter>
    </form>
  );
}
