"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { BookPlus, Library, SearchX } from "lucide-react";
import { useTranslations } from "next-intl";

import { RequiresConnectionLink } from "@/components/offline/offline-guard";
import { Button, buttonVariants } from "@/components/ui/button";
import { isNarrowed } from "@/shared/book-filters";

import { BookCard } from "./book-card";
import { booksQuery } from "./book-queries";
import { LibraryFilters } from "./library-filters";
import { useBookFilters } from "./use-book-filters";

/**
 * The user's books as a responsive grid, narrowed and ordered by the filters
 * in the URL, with loading, error, empty-library and no-results states.
 */
export function LibraryView() {
  const t = useTranslations("Library");
  const [filters, setFilters] = useBookFilters();
  const narrowed = isNarrowed(filters);
  // While new filters load, the previous results stay on screen.
  const { data: books, isPending, isError, isPlaceholderData, refetch } = useQuery({
    ...booksQuery(filters),
    placeholderData: keepPreviousData,
  });

  if (isPending) {
    return (
      <p role="status" className="text-muted-foreground">
        {t("loading")}
      </p>
    );
  }
  // A failed background refresh keeps showing the books it already has.
  if (isError && !books) {
    return (
      <div role="alert" className="flex flex-col items-start gap-3">
        <p>{t("loadError")}</p>
        <Button variant="outline" size="touch" onClick={() => refetch()}>
          {t("retry")}
        </Button>
      </div>
    );
  }
  if (books.length === 0 && !narrowed && !isPlaceholderData) return <EmptyLibrary />;

  return (
    <section className="flex flex-col gap-4">
      <LibraryFilters filters={filters} setFilters={setFilters} />
      <p role="status" className="text-sm text-muted-foreground">
        {narrowed ? t("matches", { count: books.length }) : t("count", { count: books.length })}
      </p>
      {books.length === 0 ? (
        <NoResults onClear={() => setFilters((current) => ({ sort: current.sort }))} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-busy={isPlaceholderData}>
          {books.map((book) => (
            <li key={book.id}>
              <BookCard book={book} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function EmptyLibrary() {
  const t = useTranslations("Library");
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed px-6 py-12 text-center">
      <div className="flex size-14 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <Library aria-hidden className="size-7" />
      </div>
      <h2 className="font-heading text-xl font-semibold">{t("emptyTitle")}</h2>
      <p className="max-w-sm text-muted-foreground">{t("emptyBody")}</p>
      <RequiresConnectionLink href="/library/new" className={buttonVariants({ size: "touch" })}>
        <BookPlus aria-hidden />
        {t("addFirstBook")}
      </RequiresConnectionLink>
    </div>
  );
}

/** No book matches the search and filters (the library itself isn't empty). */
function NoResults({ onClear }: { onClear: () => void }) {
  const t = useTranslations("Library");
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl bg-muted/50 px-6 py-12 text-center">
      <SearchX aria-hidden className="size-10 text-muted-foreground" />
      <h2 className="font-heading text-xl font-semibold">{t("noResultsTitle")}</h2>
      <p className="max-w-sm text-muted-foreground">{t("noResultsBody")}</p>
      <Button variant="outline" size="touch" onClick={onClear}>
        {t("clearFilters")}
      </Button>
    </div>
  );
}
