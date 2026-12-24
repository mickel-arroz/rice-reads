"use client";

import { Camera, ImageUp } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ComponentProps, ReactNode } from "react";

import type { GuardedProps } from "@/components/offline/offline-guard";
import { Button } from "@/components/ui/button";
import type es from "@/i18n/messages/es.json";

import { BookCover } from "./book-cover";
import type { useCoverPicker } from "./use-cover-picker";

/** Something wrong with a Portada, picked or sent (a `Cover.errors` message). */
export type CoverProblem = keyof (typeof es)["Cover"]["errors"];

/**
 * The Portada being chosen, as both the new-book form and a book's page show
 * it: the cover standing on its shelf (the picked image's preview once there
 * is one), what went wrong or is still being prepared, and the buttons that
 * pick an image from the gallery or the camera. While an image is previewed,
 * `previewActions` take the pick buttons' place (save, discard…).
 */
export function CoverPicker({
  label,
  className,
  picker,
  cover,
  problem = picker.problem,
  pickButtons = { disabled: picker.preparing },
  onPick,
  previewActions,
  moreActions,
}: {
  /** The section's accessible name. */
  label: string;
  className?: string;
  picker: ReturnType<typeof useCoverPicker>;
  /** The cover shown while no image is picked. */
  cover: ComponentProps<typeof BookCover>["book"];
  /** What to warn about; the picker's own problem by default. */
  problem?: CoverProblem | null;
  /** The pick buttons' props (`guard(busy)` where picking needs a connection); disabled while preparing by default. */
  pickButtons?: GuardedProps;
  /** Runs before the gallery or the camera opens. */
  onPick?: () => void;
  /** The buttons shown instead of the pick buttons while an image is previewed. */
  previewActions: ReactNode;
  /** More buttons after the pick buttons (e.g. remove the current cover). */
  moreActions?: ReactNode;
}) {
  const t = useTranslations("Cover");
  const { preview } = picker;

  function pick(open: () => void) {
    onPick?.();
    open();
  }

  return (
    <section aria-label={label} className={className}>
      <div className="flex flex-col items-center gap-3">
        {/* On a phone the cover stays book-sized while its buttons use the full width. */}
        <div className="flex w-40 flex-col sm:w-full">
          {preview ? (
            <BookCover book={{ title: cover.title, coverUrl: preview.url }} alt={t("preview")} />
          ) : (
            <BookCover book={cover} />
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

        <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-1">
          {preview ? (
            previewActions
          ) : (
            <>
              <Button type="button" variant="outline" size="touch" className="px-3" {...pickButtons} onClick={() => pick(picker.openGallery)}>
                <ImageUp aria-hidden />
                {t("pick")}
              </Button>
              <Button type="button" variant="outline" size="touch" className="px-3" {...pickButtons} onClick={() => pick(picker.openCamera)}>
                <Camera aria-hidden />
                {t("takePhoto")}
              </Button>
              {moreActions}
              <p className="col-span-2 text-center text-xs text-balance text-muted-foreground sm:col-span-1">{t("hint")}</p>
            </>
          )}
        </div>
      </div>

      {picker.inputs}
    </section>
  );
}
