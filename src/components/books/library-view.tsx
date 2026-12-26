"use client";

import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { BookPlus, Library, SearchX } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";

import { EmptyState } from "@/components/layout/empty-state";
import { RequiresConnectionLink } from "@/components/offline/offline-guard";
import { useIsOnline } from "@/components/offline/online-status";
import { useHydrated } from "@/components/query/use-hydrated";
import { NextRead } from "@/components/recommendations/next-read";
import { Button, buttonVariants } from "@/components/ui/button";
import { isNarrowed } from "@/shared/book-filters";

import { ActiveFilters } from "./active-filters";
import { BookCard, BookCardSkeleton } from "./book-card";
import { bookPageSize, bookPagesQuery } from "./book-queries";
import { useListFacets } from "./filter-facets";
import { LibraryToolbar } from "./library-toolbar";
import { useBookFilters } from "./use-book-filters";

/**
 * The user's books as a responsive grid, narrowed and ordered by the filters
 * in the URL. The server searches, filters and orders the whole library and
 * sends it in batches (ADR 0007); the next one loads before the end is in sight.
 */
export function LibraryView() {
  const t = useTranslations("Library");
  const [filters, setFilters] = useBookFilters();
  const facets = useListFacets();
  const online = useIsOnline();
  const hydrated = useHydrated();
  // The previous answer stays only for its totals: its books aren't these ones.
  const query = useInfiniteQuery({ ...bookPagesQuery(filters), placeholderData: keepPreviousData });
  const { isPlaceholderData, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = query;
  const data = hydrated ? query.data : undefined;

  const totals = data?.pages.at(-1);
  const books = isPlaceholderData ? undefined : data?.pages.flatMap((page) => page.books);
  const narrowed = isNarrowed(filters);
  const clear = () => setFilters((current) => ({ sort: current.sort }));

  if (totals?.libraryTotal === 0) return <EmptyLibrary />;

  const failed = !books && query.isError;
  const canLoadMore = online && hasNextPage && !isPlaceholderData && !query.isFetching && !isFetchNextPageError;
  const missing = books && totals ? totals.total - books.length : bookPageSize;
  const skeletons = isFetchingNextPage || (!books && !failed) ? Math.min(bookPageSize, Math.max(missing, 1)) : 0;

  return (
    <div className="flex flex-col gap-4">
      <LibraryToolbar filters={filters} setFilters={setFilters} facets={facets} />
      {hydrated && !narrowed && <NextRead />}

      <section aria-label={t("books")} className="flex flex-col gap-2">
        <div className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2">
          {hydrated && <ActiveFilters facets={facets} filters={filters} setFilters={setFilters} onClearAll={clear} />}
          <p role="status" className="ml-auto text-right text-sm text-muted-foreground tabular-nums">
            {!totals || (narrowed && isPlaceholderData)
              ? !failed && t("loading")
              : narrowed
                ? t("matches", { count: totals.total, total: totals.libraryTotal })
                : t("count", { count: totals.libraryTotal })}
          </p>
        </div>

        {failed && <LoadError text={t("loadError")} onRetry={() => void query.refetch()} />}
        {books?.length === 0 && <NoResults onClear={clear} />}

        {(skeletons > 0 || (books && books.length > 0)) && (
          <ul className="grid gap-x-10 sm:grid-cols-2 xl:grid-cols-3" aria-busy={skeletons > 0}>
            {books?.map((book) => (
              <li key={book.id}>
                <BookCard book={book} />
              </li>
            ))}
            {Array.from({ length: skeletons }, (_, index) => (
              <li key={`skeleton-${index}`} aria-hidden>
                <BookCardSkeleton index={index} />
              </li>
            ))}
          </ul>
        )}

        {canLoadMore && <LoadMore key={data?.pages.length} onReached={() => void fetchNextPage()} />}
        {isFetchNextPageError && !isFetchingNextPage && (
          <LoadError text={t("moreError")} onRetry={() => void fetchNextPage()} />
        )}
        {!online && hasNextPage && !isPlaceholderData && (
          <p className="border-t py-6 text-center text-sm text-muted-foreground">{t("moreOffline")}</p>
        )}
      </section>
    </div>
  );
}

/** Marks the end of what is loaded and says when the reader gets close to it. */
function LoadMore({ onReached }: { onReached: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const reached = useRef(onReached);
  useEffect(() => {
    reached.current = onReached;
  });
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && reached.current(),
      // Almost a screen ahead, so the batch is usually there on arrival.
      { rootMargin: "600px 0px" },
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref} aria-hidden className="h-px" />;
}

function LoadError({ text, onRetry }: { text: string; onRetry: () => void }) {
  const t = useTranslations("Library");
  return (
    <div role="alert" className="flex flex-col items-start gap-3 border-t py-6">
      <p>{text}</p>
      <Button variant="outline" size="touch" onClick={onRetry}>
        {t("retry")}
      </Button>
    </div>
  );
}

function EmptyLibrary() {
  const t = useTranslations("Library");
  return (
    <EmptyState
      icon={Library}
      title={t("emptyTitle")}
      body={t("emptyBody")}
      action={
        <RequiresConnectionLink href="/library/new" className={buttonVariants({ size: "touch" })}>
          <BookPlus aria-hidden />
          {t("addFirstBook")}
        </RequiresConnectionLink>
      }
    />
  );
}

/** No book matches the search and filters (the library itself isn't empty). */
function NoResults({ onClear }: { onClear: () => void }) {
  const t = useTranslations("Library");
  return (
    <EmptyState
      icon={SearchX}
      title={t("noResultsTitle")}
      body={t("noResultsBody")}
      action={
        <Button variant="outline" size="touch" onClick={onClear}>
          {t("clearFilters")}
        </Button>
      }
    />
  );
}
