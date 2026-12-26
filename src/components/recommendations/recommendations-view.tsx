"use client";

import { useQuery } from "@tanstack/react-query";
import { BookCheck, BookHeart, CircleAlert, Library, RefreshCw, Sparkles } from "lucide-react";
import Link from "next/link";
import { motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";

import { BookCover } from "@/components/books/book-cover";
import { BookLink } from "@/components/books/book-link";
import { booksQuery, useAddBook } from "@/components/books/book-queries";
import { EmptyState } from "@/components/layout/empty-state";
import { settle } from "@/components/layout/motion-provider";
import { useOfflineGuard } from "@/components/offline/offline-guard";
import { Button, buttonVariants } from "@/components/ui/button";
import { LoadingStatus, Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import type { Book } from "@/shared/books";
import type { Recommendation } from "@/shared/recommendations";
import { normalizeText } from "@/shared/text";

import { recommendationsQuery } from "./recommendation-queries";

/** One under another; two columns where there is room, for the lines not to run too long. */
const rowsClass = "grid gap-x-12 lg:grid-cols-2";
const rowClass = "border-b py-6 first:pt-0 lg:nth-2:pt-0";

/**
 * Asks for recommendations on demand and lists them; each one can be added as
 * a wanted book in one tap. Without read books it explains what's missing.
 */
export function RecommendationsView() {
  const t = useTranslations("Recommendations");
  const locale = useLocale();
  const recommendations = useQuery(recommendationsQuery(locale));
  const books = useQuery(booksQuery());
  const guard = useOfflineGuard();

  const readCount = books.data?.filter((book) => book.readingStatus === "read").length;
  const { data, error, isFetching } = recommendations;
  const ask = () => void recommendations.refetch();
  const noHistory =
    !data && (readCount === 0 || (error instanceof ApiError && error.code === "NO_READING_HISTORY"));

  if (noHistory) return <NoReadingHistory />;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <div className="text-sm text-muted-foreground">
          {readCount !== undefined ? t("basedOn", { count: readCount }) : books.isFetching && <Skeleton className="h-4 w-56" />}
        </div>
        {data && (
          <Button variant="outline" size="touch" onClick={ask} {...guard(isFetching)}>
            <RefreshCw aria-hidden />
            {t("askAgain")}
          </Button>
        )}
      </div>

      {error && !isFetching && (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 border-l-2 border-destructive py-1 pl-4"
        >
          <p className="flex items-start gap-2 font-medium text-pretty">
            <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-destructive" />
            {errorMessage(error) ?? t("error")}
          </p>
          <Button variant="outline" size="touch" onClick={ask} {...guard()}>
            <RefreshCw aria-hidden />
            {t("retry")}
          </Button>
        </div>
      )}

      {isFetching ? (
        <Asking />
      ) : data ? (
        <section className="flex flex-col gap-4" aria-label={t("count", { count: data.length })}>
          {data.length === 0 ? (
            <p className="border-l-2 border-input py-1 pl-4 text-pretty text-muted-foreground">{t("noneNew")}</p>
          ) : (
            <ul className={rowsClass}>
              {data.map((recommendation, index) => (
                <li key={normalizeText(recommendation.title)} className={rowClass}>
                  <RecommendationItem recommendation={recommendation} index={index} books={books.data} />
                </li>
              ))}
            </ul>
          )}
          <p className="text-sm text-muted-foreground">{t("aiNote")}</p>
        </section>
      ) : books.isPending && books.isFetching ? (
        <IntroSkeleton />
      ) : (
        !error && <Intro onAsk={ask} />
      )}
    </div>
  );
}

/** The server's message for the AI being unavailable or failing, already in the user's language. */
function errorMessage(error: Error): string | undefined {
  const known =
    error instanceof ApiError &&
    (error.code === "RECOMMENDATIONS_UNAVAILABLE" || error.code === "RECOMMENDATIONS_FAILED");
  return known ? error.message : undefined;
}

const introClass = "flex flex-col items-center gap-8 py-6 text-center";

/**
 * Before the first request: a shelf of books still to be chosen, drawn as
 * dashed outlines, and the one action that fills it.
 */
function Intro({ onAsk }: { onAsk: () => void }) {
  const t = useTranslations("Recommendations");
  const guard = useOfflineGuard();
  return (
    <div className={introClass}>
      <UnchosenShelf className="w-44 shrink-0" />
      <div className="flex flex-col items-center gap-3">
        <h2 className="font-heading text-2xl font-semibold tracking-tight">{t("introTitle")}</h2>
        <p className="max-w-prose leading-relaxed text-pretty text-muted-foreground">{t("introBody")}</p>
        <Button size="touch" className="mt-2" onClick={onAsk} {...guard()}>
          <Sparkles aria-hidden />
          {t("ask")}
        </Button>
      </div>
    </div>
  );
}

/** Heights of the outlined books on the intro's shelf. */
const unchosen = ["h-18", "h-22", "h-16", "h-20"] as const;

/** Books not yet chosen: dashed outlines standing on the shelf. Decorative. */
function UnchosenShelf({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("flex flex-col", className)}>
      <div className="flex items-end gap-2 px-2">
        {unchosen.map((height, index) => (
          <div
            key={index}
            className={cn(
              height,
              "w-8 rounded-cover border-2 border-dashed border-primary/45 bg-primary/5",
              index === 3 && "origin-bottom-left rotate-6",
            )}
          />
        ))}
      </div>
      <div className="h-2 rounded-sm bg-shelf" />
    </div>
  );
}

/** While the AI thinks: the rows to come, as outlined covers and blank lines. */
function Asking() {
  const t = useTranslations("Recommendations");
  return (
    <div className="flex flex-col gap-6">
      <LoadingStatus>{t("asking")}</LoadingStatus>
      <ul aria-hidden className={rowsClass}>
        {[0, 1, 2].map((index) => (
          <li key={index} className={`${rowClass} flex gap-4 sm:gap-6`}>
            <Skeleton
              delay={index * 150}
              className="aspect-2/3 w-18 shrink-0 rounded-cover border-2 border-dashed border-primary/40 bg-primary/5 sm:w-24"
            />
            <div className="flex flex-1 flex-col gap-2.5 pt-1">
              <Skeleton delay={index * 150} className="h-5 w-2/3" />
              <Skeleton delay={index * 150} className="h-4 w-1/3" />
              <Skeleton delay={index * 150} className="mt-2 h-4 w-full" />
              <Skeleton delay={index * 150} className="h-4 w-5/6" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Until the library says whether there is anything to recommend from. */
export function IntroSkeleton() {
  return (
    <div className={introClass}>
      <UnchosenShelf className="w-44 shrink-0 animate-pulse" />
      <div className="flex w-full flex-col items-center gap-3">
        <Skeleton className="h-7 w-3/5 max-w-xs" />
        <Skeleton className="h-4 w-full max-w-md" />
        <Skeleton className="h-4 w-4/5 max-w-sm" />
        <Skeleton className="mt-2 h-11 w-52 rounded-lg" />
      </div>
    </div>
  );
}

function NoReadingHistory() {
  const t = useTranslations("Recommendations");
  return (
    <EmptyState
      icon={BookCheck}
      title={t("noHistoryTitle")}
      body={t("noHistoryBody")}
      action={
        <Link href="/library" className={buttonVariants({ size: "touch" })}>
          <Library aria-hidden />
          {t("goToLibrary")}
        </Link>
      }
    />
  );
}

function RecommendationItem({
  recommendation,
  index,
  books,
}: {
  recommendation: Recommendation;
  index: number;
  books: Book[] | undefined;
}) {
  const t = useTranslations("Recommendations");
  const addBook = useAddBook();
  const guard = useOfflineGuard();
  const { title, author, synopsis } = recommendation;
  const added = addBook.data ?? books?.find((book) => normalizeText(book.title) === normalizeText(title));

  const accept = () =>
    addBook.mutate({ title, author, ownership: "wanted" });

  return (
    // The answer arrives as books set down one after another (no movement with reduced motion).
    <motion.article
      className="flex gap-4 sm:gap-6"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: settle, delay: index * 0.08 }}
    >
      {/* No Portada yet: the binding Rice Reads gives any book without one. */}
      <BookCover book={{ title, author, coverUrl: null }} className="w-18 shrink-0 self-start sm:w-24" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-heading text-xl leading-snug font-semibold tracking-tight text-balance">{title}</h2>
          <p className="text-sm text-muted-foreground italic">{t("by", { author })}</p>
        </div>
        <p className="max-w-prose leading-relaxed text-pretty">{synopsis}</p>
        <div className="mt-1">
          {added ? (
            <BookLink
              id={added.id}
              aria-label={t("addedLabel", { title })}
              className={buttonVariants({ variant: "ghost", size: "touch", className: "px-3 text-primary" })}
            >
              <BookCheck aria-hidden />
              {t("added")}
            </BookLink>
          ) : (
            <Button
              variant="outline"
              size="touch"
              onClick={accept}
              {...guard(addBook.isPending)}
              aria-label={t("addLabel", { title })}
            >
              <BookHeart aria-hidden />
              {addBook.isPending ? t("adding") : t("add")}
            </Button>
          )}
          {addBook.isError && (
            <p role="alert" className="mt-2 text-sm font-medium text-destructive">
              {t("addError")}
            </p>
          )}
        </div>
      </div>
    </motion.article>
  );
}
