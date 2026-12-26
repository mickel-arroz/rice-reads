"use client";

import { Pencil, Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { useContext } from "react";

import { useOfflineGuard } from "@/components/offline/offline-guard";
import { Button } from "@/components/ui/button";
import { canBeRated, type Book } from "@/shared/books";

import { RatingPromptContext } from "./rating-prompt-context";
import { Stars } from "./stars";

/** In a finished book's panel: what the user thought of it, and the way to say it or change it. */
export function BookRating({ book }: { book: Book }) {
  const t = useTranslations("Rating");
  const promptRating = useContext(RatingPromptContext);
  const guard = useOfflineGuard();
  if (!canBeRated(book.readingStatus)) return null;
  const { rating } = book;

  return (
    <section aria-label={t("title")} className="flex flex-col items-start gap-1">
      {rating ? (
        <>
          <div className="flex w-full items-center justify-between gap-2">
            <Stars stars={rating.stars} className="[&_svg]:size-5" />
            <Button variant="ghost" size="touch" className="-mr-2 px-3 text-primary" {...guard()} onClick={() => promptRating(book)}>
              <Pencil aria-hidden />
              {t("edit")}
            </Button>
          </div>
          {rating.comment && <p className="text-pretty whitespace-pre-line">{rating.comment}</p>}
        </>
      ) : (
        <Button variant="outline" size="touch" {...guard()} onClick={() => promptRating(book)}>
          <Star aria-hidden />
          {t("rate")}
        </Button>
      )}
    </section>
  );
}
