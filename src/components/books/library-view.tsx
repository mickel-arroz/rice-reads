"use client";

import { useQuery } from "@tanstack/react-query";
import { BookPlus, Library } from "lucide-react";
import { useTranslations } from "next-intl";

import { RequiresConnectionLink } from "@/components/offline/offline-guard";
import { Button, buttonVariants } from "@/components/ui/button";

import { BookCard } from "./book-card";
import { booksQuery } from "./book-queries";

/** The user's books as a responsive grid, with loading, error and empty states. */
export function LibraryView() {
  const t = useTranslations("Library");
  const { data: books, isPending, isError, refetch } = useQuery(booksQuery());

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
  if (books.length === 0) return <EmptyLibrary />;

  return (
    <section className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{t("count", { count: books.length })}</p>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {books.map((book) => (
          <li key={book.id}>
            <BookCard book={book} />
          </li>
        ))}
      </ul>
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
