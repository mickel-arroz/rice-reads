"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

import { ConfirmDestructive } from "@/components/layout/confirm-destructive";
import { Button } from "@/components/ui/button";
import type { Book } from "@/shared/books";

import { useDeleteBook } from "./book-queries";

/** Deletes a book after the user confirms it, then returns to the library. */
export function DeleteBookButton({ book }: { book: Pick<Book, "id" | "title"> }) {
  const t = useTranslations("Book");
  const router = useRouter();
  const deleteBook = useDeleteBook(book.id);

  return (
    <ConfirmDestructive
      trigger={<Button variant="destructive" size="touch" />}
      triggerContent={
        <>
          <Trash2 aria-hidden />
          {t("delete")}
        </>
      }
      title={t("deleteTitle", { title: book.title })}
      body={t("deleteBody")}
      cancel={t("deleteCancel")}
      confirm={t("deleteConfirm")}
      errorText={t("deleteError")}
      mutation={deleteBook}
      onConfirm={() => deleteBook.mutate(undefined, { onSuccess: () => router.replace("/library") })}
    />
  );
}
