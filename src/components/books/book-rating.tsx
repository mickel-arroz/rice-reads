"use client";

import { useTranslations } from "next-intl";
import { useContext } from "react";

import { useOfflineGuard } from "@/components/offline/offline-guard";
import { textLink } from "@/components/ui/text-link";
import { canBeRated, type Book } from "@/shared/books";

import { useUpdateBook } from "./book-queries";
import { RatingPromptContext } from "./rating-prompt-context";
import { StarPicker, Stars } from "./stars";

/** A book's stars in its card, empty if it has none. In a finished book they are the way to rate it. */
export function BookStars({ book }: { book: Book }) {
  const t = useTranslations("Rating");
  const promptRating = useContext(RatingPromptContext);
  const guard = useOfflineGuard();
  const rateable = canBeRated(book.readingStatus);
  const stars = <Stars stars={rateable ? (book.rating?.stars ?? null) : null} />;
  if (!rateable) return <div className="flex h-5.5 items-center">{stars}</div>;
  return (
    <button
      type="button"
      title={t("rateOf", { title: book.title })}
      {...guard()}
      onClick={() => promptRating(book)}
      // Taller than what it shows, for the finger: the margins give the extra height back.
      className="group/stars relative z-10 -my-1.5 -ml-1.5 flex h-8.5 items-center self-start outline-none disabled:pointer-events-none"
    >
      <span className="flex h-5.5 items-center rounded-md px-1.5 transition-colors group-hover/stars:bg-primary/15 group-focus-visible/stars:ring-3 group-focus-visible/stars:ring-ring/50">
        {stars}
      </span>
      <span className="sr-only">{t("rateOf", { title: book.title })}</span>
    </button>
  );
}

/**
 * In a book's panel: the user rates a finished book right on its stars (the
 * same ones again take the rating away) and may say why.
 */
export function BookRating({ book }: { book: Book }) {
  const t = useTranslations("Rating");
  const promptRating = useContext(RatingPromptContext);
  const guard = useOfflineGuard();
  const updateBook = useUpdateBook(book);
  // The stars just chosen, while they are being saved.
  const rating = updateBook.isPending ? updateBook.variables.rating : book.rating;

  if (!canBeRated(book.readingStatus)) {
    return (
      <section aria-label={t("title")} className="py-2.5">
        <Stars stars={null} className="size-6" />
        <p className="mt-1 text-sm text-muted-foreground">{t("later")}</p>
      </section>
    );
  }
  return (
    <section aria-label={t("title")} className="flex flex-col items-start gap-1 pb-1">
      <StarPicker
        inline
        legend={t("yourStars")}
        value={rating?.stars ?? null}
        {...guard()}
        onChange={(stars) => updateBook.mutate({ rating: stars && { stars, comment: book.rating?.comment ?? null } })}
      />
      {updateBook.isError && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {t("saveError")}
        </p>
      )}
      {book.rating && rating && (
        <>
          {book.rating.comment && <p className="text-pretty whitespace-pre-line">{book.rating.comment}</p>}
          <button
            type="button"
            className={textLink({ tone: "accent", className: "text-sm" })}
            {...guard(updateBook.isPending)}
            onClick={() => promptRating(book)}
          >
            {book.rating.comment ? t("editComment") : t("addComment")}
          </button>
        </>
      )}
    </section>
  );
}
