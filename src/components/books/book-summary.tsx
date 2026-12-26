"use client";

import { Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";

import { useOfflineGuard } from "@/components/offline/offline-guard";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api-client";
import type { Book } from "@/shared/books";

import { useSummaryRequest, useWriteSummary } from "./book-queries";

/** The widths of the paragraph to come. */
const lines = ["w-full", "w-[94%]", "w-full", "w-3/5"] as const;

/**
 * The Resumen IA: one paragraph the AI writes when the book is added, which
 * the user can't edit. While it is being written, its lines are drawn; a book
 * without one (from before they existed, or if the AI failed) can ask for it.
 */
export function BookSummary({ book }: { book: Book }) {
  const t = useTranslations("BookSummary");
  const writeSummary = useWriteSummary();
  const request = useSummaryRequest(book.id);
  const guard = useOfflineGuard();

  return (
    <section aria-labelledby="book-summary-title" className="flex flex-col gap-2">
      <h3 id="book-summary-title" className="font-heading text-lg font-semibold">
        {t("title")}
      </h3>
      {book.summary ? (
        <p className="max-w-prose font-heading text-[1.0625rem] leading-relaxed text-pretty">{book.summary}</p>
      ) : request.pending || book.summaryPending ? (
        <div className="flex flex-col gap-3 py-1.5">
          <p role="status" className="sr-only">
            {t("writing")}
          </p>
          {lines.map((width, index) => (
            <div
              key={index}
              aria-hidden
              className={`h-3.5 animate-pulse rounded-sm bg-muted ${width}`}
              style={{ animationDelay: `${index * 120}ms` }}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-start gap-3">
          {request.error ? (
            <p role="alert" className="text-sm font-medium text-destructive">
              {request.error instanceof ApiError ? request.error.message : t("error")}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">{t("none")}</p>
          )}
          <Button variant="outline" size="touch" {...guard()} onClick={() => writeSummary(book.id)}>
            <Sparkles aria-hidden />
            {request.error ? t("retry") : t("write")}
          </Button>
        </div>
      )}
    </section>
  );
}
