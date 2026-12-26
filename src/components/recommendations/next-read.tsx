"use client";

import { useQuery } from "@tanstack/react-query";
import { BookPlus, RefreshCw, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { BookCover } from "@/components/books/book-cover";
import { BookLink } from "@/components/books/book-link";
import { settle } from "@/components/layout/motion-provider";
import { useOfflineGuard } from "@/components/offline/offline-guard";
import { Button } from "@/components/ui/button";
import { LoadingStatus, Skeleton } from "@/components/ui/skeleton";
import { textLink } from "@/components/ui/text-link";
import type { NextRead as NextReadData } from "@/shared/recommendations";

import { nextReadQuery, useAddNextRead, useChooseNextRead, useIsChoosingNextRead } from "./next-read-queries";

/**
 * The one book to read next, between the search and the shelves. It appears
 * after marking a book as read and never asks the AI on its own: the only
 * other ways to ask are its own buttons, when an answer is missing.
 */
export function NextRead() {
  const { data: nextRead, isLoading } = useQuery(nextReadQuery);
  const choosing = useIsChoosingNextRead();
  if (isLoading) return <NextReadSkeleton />;
  if (!nextRead) return null;
  if (choosing || nextRead.status === "thinking") return <Choosing nextRead={nextRead} />;
  if (nextRead.status === "ready") return <Chosen nextRead={nextRead} />;
  return <NotChosen nextRead={nextRead} />;
}

/** A little more padding below than above: the title's line height already adds air on top. */
const slipClass = "flex flex-col gap-4 rounded-2xl border bg-card px-4 pt-4 pb-5.5 sm:px-5";

/** A slip of paper with the ribbon hanging from it: where the reader goes next. */
function Slip({ nextRead, children }: { nextRead: NextReadData; children: ReactNode }) {
  const t = useTranslations("NextRead");
  const locale = useLocale();
  const { reading, finished } = nextRead;
  const titles = new Intl.ListFormat(locale).format(reading.map(({ title }) => t("quoted", { title })));
  return (
    <section
      aria-labelledby="next-read-title"
      className={`${slipClass} relative before:absolute before:top-0 before:right-6 before:h-7 before:w-4.5 before:bg-gilt before:[clip-path:polygon(0_0,100%_0,100%_100%,50%_72%,0_100%)]`}
    >
      <header className="flex flex-col pr-10">
        <h2 id="next-read-title" className="font-heading text-lg font-semibold tracking-tight">
          {t("title")}
        </h2>
        <p className="line-clamp-2 text-sm text-muted-foreground">
          {reading.length > 0 ? t("afterReading", { titles }) : t("afterFinished", { title: finished.title })}
        </p>
      </header>
      {children}
    </section>
  );
}

function Chosen({ nextRead }: { nextRead: Extract<NextReadData, { status: "ready" }> }) {
  const t = useTranslations("NextRead");
  const guard = useOfflineGuard();
  const addNextRead = useAddNextRead();
  const { book, suggestion, about } = nextRead;
  const shown = book ?? suggestion;
  if (!shown) return null;

  return (
    <Slip nextRead={nextRead}>
      <motion.div
        key={shown.title}
        className="flex gap-4"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: settle }}
      >
        <BookCover book={shown} className="w-22 shrink-0 self-start sm:w-32" />
        <div className="flex min-w-0 flex-1 flex-col gap-2 lg:flex-row lg:gap-8">
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex flex-col gap-0.5">
              <h3 className="line-clamp-3 font-heading text-xl leading-tight font-semibold tracking-tight">
                {book ? (
                  <BookLink id={book.id} className={textLink()}>
                    {book.title}
                  </BookLink>
                ) : (
                  shown.title
                )}
              </h3>
              <p className="text-sm text-muted-foreground italic">{shown.author}</p>
            </div>
            <p className="max-w-prose text-sm leading-relaxed text-pretty">
              {about}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1 self-end text-right">
            {book ? (
              <p className="text-sm font-medium text-accent-foreground">
                {book.ownership === "wanted" ? t("wanted") : t("owned")}
              </p>
            ) : (
              <Button
                size="touch"
                aria-busy={addNextRead.isPending}
                className="aria-busy:animate-pulse"
                {...guard(addNextRead.isPending)} onClick={() => addNextRead.mutate()}>
                <BookPlus aria-hidden />
                {addNextRead.isPending ? t("adding") : t("add")}
              </Button>
            )}
            {addNextRead.isError && (
              <p role="alert" className="text-sm font-medium text-destructive">
                {t("addError")}
              </p>
            )}
          </div>
        </div>
      </motion.div>
    </Slip>
  );
}

/** While the AI chooses: a book still to be drawn. */
function Choosing({ nextRead }: { nextRead: NextReadData }) {
  const t = useTranslations("NextRead");
  return (
    <Slip nextRead={nextRead}>
      <LoadingStatus>{t("choosing")}</LoadingStatus>
      <BookToCome />
    </Slip>
  );
}

function BookToCome() {
  return (
    <div className="flex gap-4">
      <Skeleton className="aspect-2/3 w-22 shrink-0 rounded-cover border-2 border-dashed border-primary/40 bg-primary/5 sm:w-32" />
      <div className="flex flex-1 flex-col gap-2.5 pt-1">
        <Skeleton className="h-6 w-1/2 max-w-xs" />
        <Skeleton className="mb-2 h-4 w-1/3 max-w-40" />
        {["w-full", "w-[94%]", "w-full", "w-3/5"].map((width, index) => (
          <Skeleton key={index} delay={(index + 1) * 120} className={`h-3.5 max-w-prose ${width}`} />
        ))}
      </div>
    </div>
  );
}

/** Before knowing whether there is a next read. */
export function NextReadSkeleton() {
  return (
    <div className={slipClass}>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-4 w-3/5 max-w-md" />
      </div>
      <BookToCome />
    </div>
  );
}

/** Nobody asked the AI yet (the tab was closed too soon), or it failed. */
function NotChosen({ nextRead }: { nextRead: NextReadData }) {
  const t = useTranslations("NextRead");
  const chooseNextRead = useChooseNextRead();
  const guard = useOfflineGuard();
  const failed = nextRead.status === "failed";
  return (
    <Slip nextRead={nextRead}>
      <div className="flex flex-wrap items-center gap-3">
        {failed && (
          <p role="alert" className="text-sm">
            {t("failed")}
          </p>
        )}
        <Button variant="outline" size="touch" {...guard()} onClick={chooseNextRead}>
          {failed ? <RefreshCw aria-hidden /> : <Sparkles aria-hidden />}
          {failed ? t("retry") : t("choose")}
        </Button>
      </div>
    </Slip>
  );
}
