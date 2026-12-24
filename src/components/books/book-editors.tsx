"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/layout/page-header";
import type { Book } from "@/shared/books";

import { BookPageFrame, WithBook } from "./book-detail";
import { BookForm, bookFormValues, emptyBookValues } from "./book-form";
import { useAddBook, useReplaceCover, useUpdateBook } from "./book-queries";
import { CoverChooser } from "./cover-chooser";
import { useCoverPicker } from "./use-cover-picker";

/**
 * Adds a book, with its Portada if one was chosen, then opens its page. The
 * cover is uploaded right after the book is created; if only that fails, the
 * book is kept, a toast says so, and its page opens, where the cover can be chosen again.
 */
export function NewBook() {
  const t = useTranslations("BookForm");
  const cover = useTranslations("Cover");
  const router = useRouter();
  const addBook = useAddBook();
  const replaceCover = useReplaceCover();
  const picker = useCoverPicker();
  const [defaultValues] = useState(emptyBookValues);

  return (
    <BookPageFrame>
      <PageHeader title={t("newTitle")} />
      <BookForm
        defaultValues={defaultValues}
        cancelHref="/library"
        aside={({ title, author }) => <CoverChooser title={title} author={author} picker={picker} />}
        onSubmit={async (book) => {
          const added = await addBook.mutateAsync(book);
          if (picker.preview) {
            await replaceCover
              .mutateAsync({ bookId: added.id, file: picker.preview.file })
              .catch(() => toast.error(cover("savedWithoutCover")));
          }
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
      <PageHeader title={t("editTitle")} />
      <WithBook id={id}>{(book) => <EditBookForm book={book} />}</WithBook>
    </BookPageFrame>
  );
}

function EditBookForm({ book }: { book: Book }) {
  const router = useRouter();
  const updateBook = useUpdateBook(book.id);
  const page = `/library/${book.id}`;
  // The values the form opened with; a background refresh doesn't reset what the user typed.
  const [defaultValues] = useState(() => bookFormValues(book));

  return (
    <BookForm
      defaultValues={defaultValues}
      cancelHref={page}
      onSubmit={async (changes) => {
        await updateBook.mutateAsync(changes);
        router.push(page);
      }}
    />
  );
}
