"use client";

import { Camera, ImageUp, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type ChangeEvent } from "react";

import { useOfflineGuard } from "@/components/offline/offline-guard";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api-client";
import type { Book } from "@/shared/books";

import { BookCover } from "./book-cover";
import { useRemoveCover, useReplaceCover } from "./book-queries";
import { prepareCoverFile, type CoverFileProblem } from "./cover-file";

type Preview = { file: File; url: string };

type Problem = CoverFileProblem | "save" | "remove";

/**
 * A book's Portada with its controls: pick an image (gallery or camera), see
 * it before saving, save or cancel, and remove the current one. Files are
 * checked (and HEIC converted) in the browser before anything is sent.
 */
export function CoverEditor({ book, className }: { book: Book; className?: string }) {
  const t = useTranslations("Cover");
  const replaceCover = useReplaceCover(book.id);
  const removeCover = useRemoveCover(book.id);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);

  // Frees each preview's object URL once it is replaced or the editor unmounts.
  useEffect(() => (preview ? () => URL.revokeObjectURL(preview.url) : undefined), [preview]);

  async function pick(event: ChangeEvent<HTMLInputElement>) {
    const picked = event.target.files?.[0];
    event.target.value = ""; // Picking the same file again must fire `change` again.
    if (!picked) return;
    setProblem(null);
    setPreparing(true);
    const prepared = await prepareCoverFile(picked);
    setPreparing(false);
    if (!prepared.ok) return setProblem(prepared.problem);
    setPreview({ file: prepared.file, url: URL.createObjectURL(prepared.file) });
  }

  function save(file: File) {
    setProblem(null);
    replaceCover.mutate(file, {
      onSuccess: () => setPreview(null),
      onError: (error) => setProblem(serverProblem(error)),
    });
  }

  function remove() {
    setProblem(null);
    removeCover.mutate(undefined, { onError: () => setProblem("remove") });
  }

  const { offline, offlineProps } = useOfflineGuard();
  const busy = preparing || replaceCover.isPending || removeCover.isPending || offline;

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
        {preparing && (
          <p role="status" className="text-sm text-muted-foreground">
            {t("preparing")}
          </p>
        )}

        {preview ? (
          <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-1">
            <Button size="touch" className="px-3" disabled={busy} {...offlineProps} onClick={() => save(preview.file)}>
              {replaceCover.isPending ? t("saving") : t("save")}
            </Button>
            <Button variant="outline" size="touch" className="px-3" disabled={replaceCover.isPending} onClick={() => setPreview(null)}>
              {t("cancel")}
            </Button>
          </div>
        ) : (
          <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-1">
            <Button variant="outline" size="touch" className="px-3" disabled={busy} {...offlineProps} onClick={() => galleryInput.current?.click()}>
              <ImageUp aria-hidden />
              {t("pick")}
            </Button>
            <Button variant="outline" size="touch" className="px-3" disabled={busy} {...offlineProps} onClick={() => cameraInput.current?.click()}>
              <Camera aria-hidden />
              {t("takePhoto")}
            </Button>
            {book.coverUrl && (
              <Button variant="ghost" size="touch" className="col-span-2 sm:col-span-1" disabled={busy} {...offlineProps} onClick={remove}>
                <Trash2 aria-hidden />
                {t("remove")}
              </Button>
            )}
            <p className="col-span-2 text-center text-xs text-balance text-muted-foreground sm:col-span-1">{t("hint")}</p>
          </div>
        )}
      </div>

      <input ref={galleryInput} type="file" accept="image/*,.heic,.heif" hidden onChange={pick} />
      <input ref={cameraInput} type="file" accept="image/*" capture="environment" hidden onChange={pick} />
    </section>
  );
}

function serverProblem(error: unknown): Problem {
  if (error instanceof ApiError && error.code === "FILE_TOO_LARGE") return "too-large";
  if (error instanceof ApiError && error.code === "UNSUPPORTED_IMAGE") return "not-an-image";
  return "save";
}
