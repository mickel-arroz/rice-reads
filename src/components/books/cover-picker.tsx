"use client";

import { Camera, ImageUp, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ComponentProps, ReactNode } from "react";

import type { GuardedProps } from "@/components/offline/offline-guard";
import { Button } from "@/components/ui/button";
import { LoadingStatus } from "@/components/ui/skeleton";
import type es from "@/i18n/messages/es.json";
import { cn } from "@/lib/utils";

import { BookCover } from "./book-cover";
import { useOpensCamera } from "./camera-capture";
import type { useCoverPicker } from "./use-cover-picker";

/** Something wrong with a Portada, picked or sent (a `Cover.errors` message). */
export type CoverProblem = keyof (typeof es)["Cover"]["errors"];

/**
 * The Portada being chosen, as both the new-book form and a book's page show
 * it: the cover standing on its shelf (the picked image's preview once there
 * is one), what went wrong or is still being prepared, and the buttons that
 * pick an image from the gallery or, on a phone or tablet, the camera. While an image is previewed,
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
  compact = false,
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
  /** The pick buttons as icons in a row, for where the cover isn't the task at hand. */
  compact?: boolean;
}) {
  const t = useTranslations("Cover");
  const { preview } = picker;
  const camera = useOpensCamera();

  function pick(open: () => void) {
    onPick?.();
    open();
  }

  return (
    <section aria-label={label} className={className}>
      <div className="flex flex-col items-center gap-3">
        {/* On a phone the cover stays book-sized while its buttons use the full width. */}
        <div className={cn("flex w-40 flex-col sm:w-full", picker.preparing && "animate-pulse")}>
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
        {picker.preparing && <LoadingStatus>{t("preparing")}</LoadingStatus>}

        <div className={compact && !preview ? "flex gap-1" : cn("grid w-full gap-2 sm:grid-cols-1", (preview || camera) && "grid-cols-2")}>
          {preview ? (
            previewActions
          ) : (
            <>
              <PickButton icon={ImageUp} label={t("pick")} compact={compact} {...pickButtons} onClick={() => pick(picker.openGallery)} />
              {camera && (
                <PickButton icon={Camera} label={t("takePhoto")} compact={compact} {...pickButtons} onClick={() => pick(picker.openCamera)} />
              )}
              {moreActions}
              {!compact && (
                <p className="col-span-full text-center text-xs text-balance text-muted-foreground">{t("hint")}</p>
              )}
            </>
          )}
        </div>
      </div>

      {picker.inputs}
    </section>
  );
}

/** One of the actions on a cover: with its words, or only its icon where `compact`. */
export function PickButton({
  icon: Icon,
  label,
  compact,
  ...props
}: { icon: LucideIcon; label: string; compact: boolean } & ComponentProps<typeof Button>) {
  return (
    <Button
      type="button"
      variant={compact ? "ghost" : "outline"}
      size={compact ? "icon-touch" : "touch"}
      className={compact ? "text-muted-foreground" : "px-3"}
      title={compact ? label : undefined}
      {...props}
    >
      <Icon aria-hidden />
      {compact ? <span className="sr-only">{label}</span> : label}
    </Button>
  );
}
