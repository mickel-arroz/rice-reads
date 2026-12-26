"use client";

import { useTranslations } from "next-intl";
import { useEffect } from "react";

import { useIsOnline } from "@/components/offline/online-status";
import { LoadingStatus, Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api-client";
import type { Book } from "@/shared/books";

import { useSummaryRequest, useWriteSummary } from "./book-queries";

/** The widths of the paragraph to come. */
const lines = ["w-full", "w-[94%]", "w-full", "w-3/5"] as const;

/**
 * The Resumen IA: one paragraph the AI writes when the book is added, which
 * the user can't edit nor ask for. While it is being written, its lines are
 * drawn. A book without one (from before they existed, or because the AI
 * failed) gets it when it is opened.
 */
export function BookSummary({ book }: { book: Book }) {
  const t = useTranslations("BookSummary");
  const writeSummary = useWriteSummary();
  const request = useSummaryRequest(book);
  const online = useIsOnline();
  const missing = online && !book.summary && !book.summaryPending && !request;
  useEffect(() => {
    if (missing) writeSummary(book);
  }, [missing, writeSummary, book]);

  return (
    <section aria-labelledby="book-summary-title" className="flex flex-col gap-2">
      <h3 id="book-summary-title" className="font-heading text-lg font-semibold">
        {t("title")}
      </h3>
      {book.summary ? (
        <p className="max-w-prose font-heading text-[1.0625rem] leading-relaxed text-pretty">{book.summary}</p>
      ) : missing || request?.pending || book.summaryPending ? (
        <>
          <LoadingStatus>{t("writing")}</LoadingStatus>
          <SummarySkeleton />
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          {request?.error ? (request.error instanceof ApiError ? request.error.message : t("error")) : t("none")}
        </p>
      )}
    </section>
  );
}

/** The paragraph to come, line by line. */
export function SummarySkeleton() {
  return (
    <div className="flex max-w-prose flex-col gap-3 py-1.5">
      {lines.map((width, index) => (
        <Skeleton key={index} delay={index * 120} className={`h-3.5 ${width}`} />
      ))}
    </div>
  );
}
