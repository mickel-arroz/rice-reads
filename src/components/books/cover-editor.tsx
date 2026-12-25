"use client";

import { Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { useOfflineGuard } from "@/components/offline/offline-guard";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api-client";
import type { Book } from "@/shared/books";

import { useRemoveCover, useReplaceCover } from "./book-queries";
import { CoverPicker } from "./cover-picker";
import { useCoverPicker } from "./use-cover-picker";

type ServerProblem = "too-large" | "not-an-image" | "save" | "remove";

/**
 * A book's Portada with its controls: pick an image (gallery or camera), see
 * it before saving, save or cancel, and remove the current one. Files are
 * checked (and HEIC converted) in the browser before anything is sent.
 */
export function CoverEditor({ book, className }: { book: Book; className?: string }) {
  const t = useTranslations("Cover");
  const replaceCover = useReplaceCover();
  const removeCover = useRemoveCover(book.id);
  const picker = useCoverPicker();
  const [serverProblem, setServerProblem] = useState<ServerProblem | null>(null);
  const guard = useOfflineGuard();
  const { preview } = picker;
  const busy = picker.preparing || replaceCover.isPending || removeCover.isPending;

  function save(file: File) {
    setServerProblem(null);
    replaceCover.mutate(
      { bookId: book.id, file },
      { onSuccess: picker.clear, onError: (error) => setServerProblem(serverProblemOf(error)) },
    );
  }

  function remove() {
    setServerProblem(null);
    removeCover.mutate(undefined, { onError: () => setServerProblem("remove") });
  }

  return (
    <CoverPicker
      label={book.coverUrl ? t("change") : t("add")}
      className={className}
      picker={picker}
      cover={book}
      problem={picker.problem ?? serverProblem}
      pickButtons={guard(busy)}
      onPick={() => setServerProblem(null)}
      previewActions={
        preview && (
          <>
            <Button size="touch" className="px-3" {...guard(busy)} onClick={() => save(preview.file)}>
              {replaceCover.isPending ? t("saving") : t("save")}
            </Button>
            <Button variant="outline" size="touch" className="px-3" disabled={replaceCover.isPending} onClick={picker.clear}>
              {t("cancel")}
            </Button>
          </>
        )
      }
      moreActions={
        book.coverUrl && (
          <Button variant="ghost" size="touch" className="col-span-2 sm:col-span-1" {...guard(busy)} onClick={remove}>
            <Trash2 aria-hidden />
            {t("remove")}
          </Button>
        )
      }
    />
  );
}

function serverProblemOf(error: unknown): ServerProblem {
  if (error instanceof ApiError && error.code === "FILE_TOO_LARGE") return "too-large";
  if (error instanceof ApiError && error.code === "UNSUPPORTED_IMAGE") return "not-an-image";
  return "save";
}
