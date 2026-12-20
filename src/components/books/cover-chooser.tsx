"use client";

import { Camera, ImageUp, X } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

import { BookCover } from "./book-cover";
import type { useCoverPicker } from "./use-cover-picker";

/**
 * The Portada of a book not saved yet. Until an image is chosen, the binding
 * Rice Reads gives a book without one is stamped with the title and author as
 * they are typed; a chosen image shows as its preview, and is uploaded once
 * the book is saved.
 */
export function CoverChooser({
  title,
  author,
  picker,
}: {
  title: string;
  author: string;
  picker: ReturnType<typeof useCoverPicker>;
}) {
  const t = useTranslations("Cover");
  const form = useTranslations("BookForm");
  const { preview, preparing, problem } = picker;

  return (
    <section aria-label={form("cover")} className="flex flex-col items-center gap-3">
      <div className="flex w-40 flex-col sm:w-full">
        {preview ? (
          <BookCover book={{ title, coverUrl: preview.url }} alt={t("preview")} />
        ) : (
          <BookCover book={{ title, author, coverUrl: null }} />
        )}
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

      {/* Choosing an image saves nothing yet, so it needs no connection. */}
      <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-1">
        {preview ? (
          <Button type="button" variant="outline" size="touch" className="col-span-2 px-3 sm:col-span-1" onClick={picker.clear}>
            <X aria-hidden />
            {t("discard")}
          </Button>
        ) : (
          <>
            <Button type="button" variant="outline" size="touch" className="px-3" disabled={preparing} onClick={picker.openGallery}>
              <ImageUp aria-hidden />
              {t("pick")}
            </Button>
            <Button type="button" variant="outline" size="touch" className="px-3" disabled={preparing} onClick={picker.openCamera}>
              <Camera aria-hidden />
              {t("takePhoto")}
            </Button>
          </>
        )}
        <p className="col-span-2 text-center text-xs text-balance text-muted-foreground sm:col-span-1">{t("hint")}</p>
      </div>
      {picker.inputs}
    </section>
  );
}
