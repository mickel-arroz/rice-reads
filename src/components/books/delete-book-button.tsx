"use client";

import { Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";

import { ConfirmDestructive } from "@/components/layout/confirm-destructive";
import { Button } from "@/components/ui/button";
import type { Book } from "@/shared/books";

import { useDeleteBook } from "./book-queries";

/** Deletes a book after the user confirms it, then calls `onDeleted`. */
export function DeleteBookButton({ book, onDeleted }: { book: Pick<Book, "id" | "title">; onDeleted: () => void }) {
  const t = useTranslations("Book");
  const deleteBook = useDeleteBook(book.id);

  return (
    <ConfirmDestructive
      trigger={<Button variant="ghost" size="touch" className="px-3 text-sm text-destructive hover:bg-destructive/10 hover:text-destructive" />}
      triggerContent={
        <>
          <Trash2 aria-hidden />
          <span className="max-sm:sr-only">{t("delete")}</span>
        </>
      }
      title={t("deleteTitle", { title: book.title })}
      body={t("deleteBody")}
      cancel={t("deleteCancel")}
      confirm={t("deleteConfirm")}
      errorText={t("deleteError")}
      mutation={deleteBook}
      onConfirm={() => deleteBook.mutate(undefined, { onSuccess: onDeleted })}
    />
  );
}
