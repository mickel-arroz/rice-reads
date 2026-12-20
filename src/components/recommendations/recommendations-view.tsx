"use client";

import { useQuery } from "@tanstack/react-query";
import { BookCheck, BookHeart, Library, RefreshCw, Sparkles } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { CSSProperties } from "react";

import { booksQuery, useAddBook } from "@/components/books/book-queries";
import { CategoryList } from "@/components/books/category-list";
import { useOfflineGuard } from "@/components/offline/offline-guard";
import { Button, buttonVariants } from "@/components/ui/button";
import { ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import type { Book } from "@/shared/books";
import { titleKey, type Recommendation } from "@/shared/recommendations";

import { recommendationsQuery } from "./recommendation-queries";

/**
 * Asks for recommendations on demand and lists them; each one can be added as
 * a wanted book in one tap. Without read books it explains what's missing.
 */
export function RecommendationsView() {
  const t = useTranslations("Recommendations");
  const locale = useLocale();
  const recommendations = useQuery(recommendationsQuery(locale));
  const books = useQuery(booksQuery());
  const { offline, offlineProps } = useOfflineGuard();

  const readCount = books.data?.filter((book) => book.readingStatus === "read").length;
  const { data, error, isFetching } = recommendations;
  const ask = () => void recommendations.refetch();
  const noHistory =
    !data && (readCount === 0 || (error instanceof ApiError && error.code === "NO_READING_HISTORY"));

  if (noHistory) return <NoReadingHistory />;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {readCount !== undefined && t("basedOn", { count: readCount })}
        </p>
        {data && (
          <Button variant="outline" size="touch" onClick={ask} disabled={offline || isFetching} {...offlineProps}>
            <RefreshCw aria-hidden className={cn(isFetching && "animate-spin motion-reduce:animate-none")} />
            {isFetching ? t("asking") : t("askAgain")}
          </Button>
        )}
      </div>

      {error && !isFetching && (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4"
        >
          <p className="font-medium">{errorMessage(error) ?? t("error")}</p>
          <Button variant="outline" size="touch" onClick={ask} disabled={offline} {...offlineProps}>
            <RefreshCw aria-hidden />
            {t("retry")}
          </Button>
        </div>
      )}

      {data ? (
        <section className="flex flex-col gap-4" aria-label={t("count", { count: data.length })} aria-busy={isFetching}>
          {data.length === 0 ? (
            <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">{t("noneNew")}</p>
          ) : (
            <ul className={cn("flex flex-col divide-y transition-opacity", isFetching && "opacity-60")}>
              {data.map((recommendation, index) => (
                <li key={titleKey(recommendation.title)} className="py-5 first:pt-0 last:pb-0">
                  <RecommendationItem recommendation={recommendation} index={index} books={books.data} />
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs text-muted-foreground">{t("aiNote")}</p>
        </section>
      ) : isFetching ? (
        <Asking />
      ) : (
        !error && <Intro onAsk={ask} />
      )}
    </div>
  );
}

/** The server's message for the AI being unavailable or failing, already in the user's language. */
function errorMessage(error: Error): string | undefined {
  const known = error instanceof ApiError && (error.status === 502 || error.status === 503);
  return known ? error.message : undefined;
}

function Intro({ onAsk }: { onAsk: () => void }) {
  const t = useTranslations("Recommendations");
  const { offline, offlineProps } = useOfflineGuard();
  return (
    <div className="flex flex-col items-start gap-4 rounded-2xl bg-accent/60 p-6 text-accent-foreground sm:p-8">
      <Sparkles aria-hidden className="size-8" />
      <h2 className="font-heading text-2xl font-semibold tracking-tight">{t("introTitle")}</h2>
      <p className="max-w-prose">{t("introBody")}</p>
      <Button size="touch" onClick={onAsk} disabled={offline} {...offlineProps}>
        <Sparkles aria-hidden />
        {t("ask")}
      </Button>
    </div>
  );
}

/** Placeholder covers while the AI thinks. */
function Asking() {
  const t = useTranslations("Recommendations");
  return (
    <div className="flex flex-col gap-4">
      <p role="status" className="text-muted-foreground">
        {t("asking")}
      </p>
      <ul aria-hidden className="flex flex-col gap-5">
        {[0, 1, 2].map((index) => (
          <li key={index} className="flex gap-4">
            <div
              className="aspect-2/3 w-16 shrink-0 self-start animate-pulse rounded-md bg-muted motion-reduce:animate-none sm:w-24"
              style={{ animationDelay: `${index * 150}ms` }}
            />
            <div className="flex flex-1 flex-col gap-2 pt-1">
              <div className="h-5 w-2/3 animate-pulse rounded bg-muted motion-reduce:animate-none" />
              <div className="h-4 w-1/3 animate-pulse rounded bg-muted motion-reduce:animate-none" />
              <div className="mt-2 h-4 w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-muted motion-reduce:animate-none" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function NoReadingHistory() {
  const t = useTranslations("Recommendations");
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed px-6 py-12 text-center">
      <div className="flex size-14 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <BookCheck aria-hidden className="size-7" />
      </div>
      <h2 className="font-heading text-xl font-semibold">{t("noHistoryTitle")}</h2>
      <p className="max-w-sm text-muted-foreground">{t("noHistoryBody")}</p>
      <Link href="/library" className={buttonVariants({ size: "touch" })}>
        <Library aria-hidden />
        {t("goToLibrary")}
      </Link>
    </div>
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
  const { offline, offlineProps } = useOfflineGuard();
  const { title, author, categories, synopsis } = recommendation;
  const added = addBook.data ?? books?.find((book) => titleKey(book.title) === titleKey(title));

  const accept = () =>
    addBook.mutate({ title, author, categories, description: synopsis, ownership: "wanted" });

  return (
    <article
      className="flex animate-in gap-4 fill-mode-both fade-in slide-in-from-bottom-2 duration-500 motion-reduce:animate-none"
      style={{ animationDelay: `${index * 80}ms` }}
    >
      <TitleCover recommendation={recommendation} />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div>
          <h2 className="font-heading text-lg leading-snug font-semibold text-balance">{title}</h2>
          <p className="text-sm text-muted-foreground">{t("by", { author })}</p>
        </div>
        <CategoryList codes={categories} />
        <p className="max-w-prose text-sm leading-relaxed text-pretty">{synopsis}</p>
        <div className="mt-1">
          {added ? (
            <Link
              href={`/library/${added.id}`}
              aria-label={t("addedLabel", { title })}
              className={buttonVariants({ variant: "ghost", size: "touch", className: "px-3 text-primary" })}
            >
              <BookCheck aria-hidden />
              {t("added")}
            </Link>
          ) : (
            <Button
              variant="outline"
              size="touch"
              onClick={accept}
              disabled={offline || addBook.isPending}
              aria-label={t("addLabel", { title })}
              {...offlineProps}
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
    </article>
  );
}

// The chart tones of the theme, so each recommendation's cover reads apart from its neighbours.
const coverTones = ["--chart-1", "--chart-2", "--chart-3", "--chart-4", "--chart-5"];

/**
 * A recommendation has no Portada yet: a typeset one stands in, a cloth-like
 * block in one of the theme's tones with the title and author on it.
 */
function TitleCover({ recommendation }: { recommendation: Recommendation }) {
  const tone = coverTones[hash(recommendation.title) % coverTones.length];
  return (
    <div
      aria-hidden
      style={{ "--tone": `var(${tone})` } as CSSProperties}
      className="relative flex aspect-2/3 w-16 shrink-0 self-start flex-col justify-between overflow-hidden rounded-md bg-[color-mix(in_oklch,var(--tone)_22%,var(--card))] py-2 pr-1.5 pl-3 shadow-sm ring-1 ring-foreground/10 sm:w-24"
    >
      <span className="absolute inset-y-0 left-0 w-1.5 bg-(--tone)" />
      <span className="line-clamp-4 hidden font-heading text-xs leading-tight font-semibold text-foreground hyphens-auto sm:block">
        {recommendation.title}
      </span>
      <span className="line-clamp-2 hidden text-[0.6rem] leading-tight text-muted-foreground sm:block">
        {recommendation.author}
      </span>
    </div>
  );
}

function hash(text: string): number {
  let value = 0;
  for (const char of text) value = (value * 31 + char.charCodeAt(0)) >>> 0;
  return value;
}
