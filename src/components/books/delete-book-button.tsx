"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useOfflineGuard } from "@/components/offline/offline-guard";
import { Button } from "@/components/ui/button";
import type { Book } from "@/shared/books";

import { useDeleteBook } from "./book-queries";

/** Deletes a book after the user confirms it, then returns to the library. */
export function DeleteBookButton({ book }: { book: Pick<Book, "id" | "title"> }) {
  const t = useTranslations("Book");
  const router = useRouter();
  const deleteBook = useDeleteBook(book.id);
  const { offline, offlineProps } = useOfflineGuard();

  return (
    <AlertDialog onOpenChange={(open) => open && deleteBook.reset()}>
      <AlertDialogTrigger render={<Button variant="destructive" size="touch" disabled={offline} {...offlineProps} />}>
        <Trash2 aria-hidden />
        {t("delete")}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("deleteTitle", { title: book.title })}</AlertDialogTitle>
          <AlertDialogDescription>{t("deleteBody")}</AlertDialogDescription>
        </AlertDialogHeader>
        {deleteBook.isError && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {t("deleteError")}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel size="touch">{t("deleteCancel")}</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            size="touch"
            disabled={deleteBook.isPending || offline}
            {...offlineProps}
            onClick={() => deleteBook.mutate(undefined, { onSuccess: () => router.replace("/library") })}
          >
            {t("deleteConfirm")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
