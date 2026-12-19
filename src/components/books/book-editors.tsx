"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

import { isNotFound } from "@/lib/api-client";
import type { Book } from "@/shared/books";

import { BookPageFrame } from "./book-detail";
import { BookForm, type BookFormValues } from "./book-form";
import { bookQuery, useAddBook, useUpdateBook } from "./book-queries";

/** Adds a book, then opens its page. */
export function NewBook() {
  const t = useTranslations("BookForm");
  const router = useRouter();
  const addBook = useAddBook();

  return (
    <BookPageFrame>
      <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("newTitle")}</h1>
      <BookForm
        cancelHref="/library"
        onSubmit={async (book) => {
          const added = await addBook.mutateAsync(book);
          router.push(`/library/${added.id}`);
        }}
      />
    </BookPageFrame>
  );
}

/** Edits a book, then returns to its page. */
export function EditBook({ id }: { id: string }) {
  const t = useTranslations("BookForm");
  const tBook = useTranslations("Book");
  const { data: book, error, isPending } = useQuery(bookQuery(id));

  return (
    <BookPageFrame>
      <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("editTitle")}</h1>
      {isPending ? (
        <p role="status" className="text-muted-foreground">
          {tBook("loading")}
        </p>
      ) : isNotFound(error) || !book ? (
        <p role="alert">{isNotFound(error) ? tBook("notFound") : tBook("loadError")}</p>
      ) : (
        // A failed background refresh keeps the form and what the user typed.
        <EditBookForm book={book} />
      )}
    </BookPageFrame>
  );
}

function EditBookForm({ book }: { book: Book }) {
  const router = useRouter();
  const updateBook = useUpdateBook(book.id);
  const page = `/library/${book.id}`;

  return (
    <BookForm
      defaultValues={formValues(book)}
      cancelHref={page}
      onSubmit={async (changes) => {
        await updateBook.mutateAsync(changes);
        router.push(page);
      }}
    />
  );
}

function formValues({ title, author, description, categories }: Book): BookFormValues {
  return { title, author, description: description ?? "", categories };
}
