"use client";

import { useTranslations } from "next-intl";
import { useCallback, useState, type FormEvent, type ReactNode } from "react";

import { useOfflineGuard } from "@/components/offline/offline-guard";
import { useChooseNextRead } from "@/components/recommendations/next-read-queries";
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
import { Textarea } from "@/components/ui/textarea";
import { bookLimits, type Book, type Stars } from "@/shared/books";

import { useUpdateBook } from "./book-queries";
import { RatingPromptContext, type PromptRating } from "./rating-prompt-context";
import { StarPicker } from "./stars";

/**
 * Lets everything inside ask for a book's rating (`RatingPromptContext`), in
 * one dialog that outlives whoever asked. The book panel has its own, so the
 * dialog opens over the panel instead of beside it.
 *
 * Once a book just read is rated, or the user skips it, the AI chooses the
 * next read: in that order, so it knows what they thought.
 */
export function RatingPrompt({ children }: { children: ReactNode }) {
  const t = useTranslations("Rating");
  const chooseNextRead = useChooseNextRead();
  const [asked, setAsked] = useState<{ book: Book; justFinished: boolean } | null>(null);
  // The book stays while the dialog closes, so its words don't vanish first.
  const [open, setOpen] = useState(false);

  const prompt = useCallback<PromptRating>((book, { justFinished = false } = {}) => {
    setAsked({ book, justFinished });
    setOpen(true);
  }, []);

  function close() {
    setOpen(false);
    if (asked?.justFinished && asked.book.readingStatus === "read") chooseNextRead();
  }

  return (
    <RatingPromptContext value={prompt}>
      {children}
      <Dialog open={open} onOpenChange={(next) => !next && close()}>
        {/* Wide enough for its three buttons in one row. */}
        <DialogContent
          showCloseButton={false}
          className="sm:max-w-[34rem]"
          // It lets the gilt on the cover be seen first (`gildCover`).
          late={asked?.justFinished && asked.book.readingStatus === "read"}
        >
          <DialogHeader>
            <DialogTitle>{t("question", { title: asked?.book.title ?? "" })}</DialogTitle>
            <DialogDescription>{t("why")}</DialogDescription>
          </DialogHeader>
          {open && asked && <RatingForm book={asked.book} justFinished={asked.justFinished} onDone={close} />}
        </DialogContent>
      </Dialog>
    </RatingPromptContext>
  );
}

function RatingForm({ book, justFinished, onDone }: { book: Book; justFinished: boolean; onDone: () => void }) {
  const t = useTranslations("Rating");
  const updateBook = useUpdateBook(book);
  const guard = useOfflineGuard();
  const [stars, setStars] = useState<Stars | null>(book.rating?.stars ?? null);
  const [comment, setComment] = useState(book.rating?.comment ?? "");
  const [missingStars, setMissingStars] = useState(false);

  // Taking the stars off a rated book, and saving, leaves it as if never rated.
  const removes = !stars && book.rating !== null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!stars && !removes) return setMissingStars(true);
    updateBook.mutate({ rating: stars && { stars, comment } }, { onSuccess: onDone });
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <StarPicker
        legend={t("yourStars")}
        value={stars}
        error={missingStars && !stars ? t("starsRequired") : undefined}
        onChange={setStars}
      />
      <FormField label={t("comment")} optional={t("optional")}>
        {(field) => (
          <Textarea
            {...field}
            rows={3}
            maxLength={bookLimits.ratingComment}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
          />
        )}
      </FormField>
      {updateBook.isError && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {t("saveError")}
        </p>
      )}
      <DialogFooter>
        {book.rating && stars && !justFinished && (
          <Button
            type="button"
            variant="ghost"
            size="touch"
            className="px-3 text-destructive sm:mr-auto"
            {...guard(updateBook.isPending)}
            onClick={() => updateBook.mutate({ rating: null }, { onSuccess: onDone })}
          >
            {t("remove")}
          </Button>
        )}
        <DialogClose render={<Button type="button" variant="outline" size="touch" />}>
          {justFinished ? t("notNow") : t("cancel")}
        </DialogClose>
        <Button type="submit" size="touch" {...guard(updateBook.isPending)}>
          {removes ? t("remove") : t("save")}
        </Button>
      </DialogFooter>
    </form>
  );
}
