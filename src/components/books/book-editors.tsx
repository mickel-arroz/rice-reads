"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

import type { Book } from "@/shared/books";

import { BookPageFrame, WithBook } from "./book-detail";
import { BookForm, type BookFormValues } from "./book-form";
import { useAddBook, useUpdateBook } from "./book-queries";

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

  return (
    <BookPageFrame>
      <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("editTitle")}</h1>
      <WithBook id={id}>{(book) => <EditBookForm book={book} />}</WithBook>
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
