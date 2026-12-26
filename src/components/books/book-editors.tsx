"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/layout/page-header";
import { pageClass } from "@/components/layout/page-width";
import { Button, buttonVariants } from "@/components/ui/button";
import type { Book } from "@/shared/books";

import { bookHref } from "./book-panel-url";
import { BookForm, bookFormValues, emptyBookValues } from "./book-form";
import { useAddBook, useReplaceCover, useUpdateBook } from "./book-queries";
import { CoverChooser } from "./cover-chooser";
import { useCoverPicker } from "./use-cover-picker";

/**
 * Adds a book, with its Portada if one was chosen, then opens it in the library. The
 * cover is uploaded right after the book is created; if only that fails, the
 * book is kept, a toast says so, and its panel opens, where the cover can be chosen again.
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
    <div className={`${pageClass} gap-6`}>
      <PageHeader title={t("newTitle")} lead={t("newLead")} />
      <BookForm
        defaultValues={defaultValues}
        cancel={<Link href="/library" className={buttonVariants({ variant: "outline", size: "touch" })}>{t("cancel")}</Link>}
        aside={({ title, author }) => <CoverChooser title={title} author={author} picker={picker} />}
        onSubmit={async (book) => {
          const added = await addBook.mutateAsync(book);
          if (picker.preview) {
            await replaceCover
              .mutateAsync({ bookId: added.id, file: picker.preview.file })
              .catch(() => toast.error(cover("savedWithoutCover")));
          }
          router.push(bookHref(added.id));
        }}
      />
    </div>
  );
}

/** Edits a book in its panel; saving or cancelling calls `onDone`. */
export function EditBookForm({ book, onDone }: { book: Book; onDone: () => void }) {
  const t = useTranslations("BookForm");
  const updateBook = useUpdateBook(book);
  // The values the form opened with; a background refresh doesn't reset what the user typed.
  const [defaultValues] = useState(() => bookFormValues(book));

  return (
    <BookForm
      defaultValues={defaultValues}
      cancel={
        <Button type="button" variant="outline" size="touch" onClick={onDone}>
          {t("cancel")}
        </Button>
      }
      onSubmit={async (changes) => {
        await updateBook.mutateAsync(changes);
        onDone();
      }}
    />
  );
}
