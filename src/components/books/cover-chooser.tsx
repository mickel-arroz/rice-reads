"use client";

import { X } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

import { CoverPicker } from "./cover-picker";
import type { useCoverPicker } from "./use-cover-picker";

/**
 * The Portada of a book not saved yet. Until an image is chosen, the binding
 * Rice Reads gives a book without one is stamped with the title and author as
 * they are typed; a chosen image shows as its preview, and is uploaded once
 * the book is saved. Choosing an image saves nothing yet, so it needs no connection.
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

  return (
    <CoverPicker
      label={form("cover")}
      picker={picker}
      cover={{ title, author, coverUrl: null }}
      previewActions={
        <Button type="button" variant="outline" size="touch" className="col-span-2 px-3 sm:col-span-1" onClick={picker.clear}>
          <X aria-hidden />
          {t("discard")}
        </Button>
      }
    />
  );
}
