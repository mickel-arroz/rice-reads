"use client";

import { Camera, ImageUp, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { useOfflineGuard } from "@/components/offline/offline-guard";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api-client";
import type { Book } from "@/shared/books";

import { BookCover } from "./book-cover";
import { useRemoveCover, useReplaceCover } from "./book-queries";
import type { CoverFileProblem } from "./cover-file";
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
  const problem: CoverFileProblem | ServerProblem | null = picker.problem ?? serverProblem;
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

  function choose(open: () => void) {
    setServerProblem(null);
    open();
  }

  return (
    <section aria-label={book.coverUrl ? t("change") : t("add")} className={className}>
      <div className="flex flex-col items-center gap-3">
        {/* On a phone the cover stays book-sized while its buttons use the full width. */}
        <div className="flex w-40 flex-col sm:w-full">
          {preview ? (
            <BookCover book={{ title: book.title, coverUrl: preview.url }} alt={t("preview")} />
          ) : (
            <BookCover book={book} />
          )}
          {/* The shelf the book stands on. */}
          <div aria-hidden className="-mx-2 h-2 rounded-sm bg-shelf" />
        </div>

        {problem && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {t(`errors.${problem}`)}
          </p>
        )}
        {picker.preparing && (
          <p role="status" className="text-sm text-muted-foreground">
            {t("preparing")}
          </p>
        )}

        {preview ? (
          <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-1">
            <Button size="touch" className="px-3" {...guard(busy)} onClick={() => save(preview.file)}>
              {replaceCover.isPending ? t("saving") : t("save")}
            </Button>
            <Button
              variant="outline"
              size="touch"
              className="px-3"
              disabled={replaceCover.isPending}
              onClick={picker.clear}
            >
              {t("cancel")}
            </Button>
          </div>
        ) : (
          <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-1">
            <Button
              variant="outline"
              size="touch"
              className="px-3"
              {...guard(busy)}
              onClick={() => choose(picker.openGallery)}
            >
              <ImageUp aria-hidden />
              {t("pick")}
            </Button>
            <Button
              variant="outline"
              size="touch"
              className="px-3"
              {...guard(busy)}
              onClick={() => choose(picker.openCamera)}
            >
              <Camera aria-hidden />
              {t("takePhoto")}
            </Button>
            {book.coverUrl && (
              <Button variant="ghost" size="touch" className="col-span-2 sm:col-span-1" {...guard(busy)} onClick={remove}>
                <Trash2 aria-hidden />
                {t("remove")}
              </Button>
            )}
            <p className="col-span-2 text-center text-xs text-balance text-muted-foreground sm:col-span-1">{t("hint")}</p>
          </div>
        )}
      </div>

      {picker.inputs}
    </section>
  );
}

function serverProblemOf(error: unknown): ServerProblem {
  if (error instanceof ApiError && error.code === "FILE_TOO_LARGE") return "too-large";
  if (error instanceof ApiError && error.code === "UNSUPPORTED_IMAGE") return "not-an-image";
  return "save";
}
