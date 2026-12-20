"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Pencil } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { BookCollections } from "@/components/collections/book-collections";
import { RequiresConnectionLink } from "@/components/offline/offline-guard";
import { buttonVariants } from "@/components/ui/button";
import { isNotFound } from "@/lib/api-client";
import type { Book } from "@/shared/books";

import { BookStatusControls } from "./book-status-controls";
import { bookQuery } from "./book-queries";
import { CategoryList } from "./category-list";
import { CoverEditor } from "./cover-editor";
import { DeleteBookButton } from "./delete-book-button";

/** A book's page: every field, plus edit and delete. */
export function BookDetail({ id }: { id: string }) {
  return (
    <BookPageFrame>
      <WithBook id={id}>{(book) => <BookFacts book={book} />}</WithBook>
    </BookPageFrame>
  );
}

/**
 * Loads book `id` and renders `children` with it, or says why it can't. Once
 * loaded, the book stays on screen even if a background refresh fails (so
 * open dialogs and typed text survive), unless it is gone: deleted elsewhere.
 */
export function WithBook({ id, children }: { id: string; children: (book: Book) => ReactNode }) {
  const t = useTranslations("Book");
  const { data: book, error, isPending } = useQuery(bookQuery(id));

  if (isPending) {
    return (
      <p role="status" className="text-muted-foreground">
        {t("loading")}
      </p>
    );
  }
  if (isNotFound(error)) return <p role="alert">{t("notFound")}</p>;
  if (!book) return <p role="alert">{t("loadError")}</p>;
  return children(book);
}

/** The width and the way back shared by a book's pages. */
export function BookPageFrame({ children }: { children: ReactNode }) {
  const t = useTranslations("Book");
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <Link
        href="/library"
        className={buttonVariants({ variant: "ghost", className: "-ml-2 h-11 self-start px-2 text-muted-foreground" })}
      >
        <ArrowLeft aria-hidden />
        {t("backToLibrary")}
      </Link>
      {children}
    </div>
  );
}

function BookFacts({ book }: { book: Book }) {
  const t = useTranslations("Book");

  return (
    <article className="flex flex-col gap-8 sm:flex-row sm:items-start sm:gap-10">
      <CoverEditor book={book} className="w-40 shrink-0 self-center sm:w-56 sm:self-start" />
      <div className="flex min-w-0 flex-1 flex-col gap-6">
        <header className="flex flex-col gap-2">
          <h1 className="font-heading text-[2.25rem] leading-[1.05] font-semibold tracking-[-0.025em] md:text-[3rem]">
            {book.title}
          </h1>
          <p className="text-xl text-muted-foreground italic">{book.author}</p>
        </header>

        <BookStatusControls book={book} />

        {book.categories.length > 0 && (
          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-lg font-semibold">{t("categories")}</h2>
            <CategoryList codes={book.categories} />
          </section>
        )}

        <BookCollections bookId={book.id} />

        {book.description && (
          <section className="flex flex-col gap-2">
            <h2 className="font-heading text-lg font-semibold">{t("description")}</h2>
            <p className="max-w-prose font-heading text-lg leading-relaxed whitespace-pre-line">{book.description}</p>
          </section>
        )}

        <p className="text-sm text-muted-foreground">
          {t("addedOn", { date: new Date(book.createdAt) })}
        </p>

        <div className="flex flex-wrap gap-3 border-t pt-6">
          <RequiresConnectionLink
            href={`/library/${book.id}/edit`}
            className={buttonVariants({ variant: "outline", size: "touch" })}
          >
            <Pencil aria-hidden />
            {t("edit")}
          </RequiresConnectionLink>
          <DeleteBookButton book={book} />
        </div>
      </div>
    </article>
  );
}
