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
import type { NextRead as NextReadData } from "@/shared/recommendations";

import { nextReadQuery, useAddNextRead, useChooseNextRead, useIsChoosingNextRead } from "./next-read-queries";

/**
 * The one book to read next, between the search and the shelves. It appears
 * after marking a book as read and never asks the AI on its own: the only
 * other ways to ask are its own buttons, when an answer is missing.
 */
export function NextRead() {
  const { data: nextRead } = useQuery(nextReadQuery);
  const choosing = useIsChoosingNextRead();
  if (!nextRead) return null;
  if (choosing || nextRead.status === "thinking") return <Choosing nextRead={nextRead} />;
  if (nextRead.status === "ready") return <Chosen nextRead={nextRead} />;
  return <NotChosen nextRead={nextRead} />;
}

/** A slip of paper with the ribbon hanging from it: where the reader goes next. */
function Slip({ nextRead, children }: { nextRead: NextReadData; children: ReactNode }) {
  const t = useTranslations("NextRead");
  const locale = useLocale();
  const { reading, finished } = nextRead;
  const titles = new Intl.ListFormat(locale).format(reading.map(({ title }) => t("quoted", { title })));
  return (
    <section
      aria-labelledby="next-read-title"
      className="relative flex flex-col gap-4 rounded-2xl border bg-card px-4 py-4 before:absolute before:top-0 before:right-6 before:h-7 before:w-4.5 before:bg-primary before:[clip-path:polygon(0_0,100%_0,100%_100%,50%_72%,0_100%)] sm:px-5"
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
  const { book, suggestion, reason } = nextRead;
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
        <BookCover book={shown} className="w-16 shrink-0 self-start sm:w-20" />
        <div className="flex min-w-0 flex-1 flex-col gap-2 lg:flex-row lg:items-end lg:gap-8">
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex flex-col gap-0.5">
              <h3 className="line-clamp-3 font-heading text-xl leading-tight font-semibold tracking-tight">
                {book ? (
                  <BookLink
                    id={book.id}
                    className="rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {book.title}
                  </BookLink>
                ) : (
                  shown.title
                )}
              </h3>
              <p className="text-sm text-muted-foreground italic">{shown.author}</p>
            </div>
            {suggestion && <p className="max-w-prose text-sm leading-relaxed text-pretty">{suggestion.synopsis}</p>}
            <p className="max-w-prose text-sm leading-relaxed text-pretty">{reason}</p>
          </div>
          <div className="flex shrink-0 flex-col items-start gap-1 lg:items-end">
            {book ? (
              <p className="text-sm font-medium text-accent-foreground">
                {book.ownership === "wanted" ? t("wanted") : t("owned")}
              </p>
            ) : (
              <Button size="touch" {...guard(addNextRead.isPending)} onClick={() => addNextRead.mutate()}>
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
      <div className="flex gap-4">
        <div
          aria-hidden
          className="aspect-2/3 w-16 shrink-0 animate-pulse rounded-cover border-2 border-dashed border-primary/40 bg-primary/5 sm:w-20"
        />
        <div className="flex flex-1 flex-col gap-2.5 pt-1">
          <p role="status" className="text-sm text-muted-foreground">
            {t("choosing")}
          </p>
          <div aria-hidden className="h-5 w-2/3 max-w-xs animate-pulse rounded-sm bg-muted" />
          <div aria-hidden className="h-4 w-full max-w-md animate-pulse rounded-sm bg-muted" />
        </div>
      </div>
    </Slip>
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
