"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { BookCollections } from "@/components/collections/book-collections";
import { QueryView } from "@/components/layout/query-view";
import { useOfflineGuard } from "@/components/offline/offline-guard";
import { Button } from "@/components/ui/button";
import { Dialog, DialogOverlay, DialogPortal, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { isNotFound } from "@/lib/api-client";
import type { Book } from "@/shared/books";

import { EditBookForm } from "./book-editors";
import { flyHome, flyToPanel } from "./book-flight";
import { bookQuery, findLoadedBook } from "./book-queries";
import { BookRating } from "./book-rating";
import { LoanLine, OwnershipSelect, ReadingStatusSelect } from "./book-status-controls";
import { BookSummary, SummarySkeleton } from "./book-summary";
import { CoverEditor } from "./cover-editor";
import { DeleteBookButton } from "./delete-book-button";
import { closeBookPanel, useOpenBookId } from "./open-book";
import { RatingPrompt } from "./rating-prompt";

/**
 * A book's details over the page they were opened from: a sheet that slides in
 * from the right. The URL says which book (`open-book.ts`). Mounted once
 * for every private page.
 */
export function BookPanel() {
  const id = useOpenBookId();
  // The last book stays while the sheet slides out.
  const [shownId, setShownId] = useState(id);
  const [editing, setEditing] = useState(false);
  if (id && id !== shownId) {
    setShownId(id);
    setEditing(false);
  }
  if (!id && editing) setEditing(false);
  const popup = useRef<HTMLDivElement>(null);
  const lastId = useRef<string | null>(null);
  useLayoutEffect(() => {
    const last = lastId.current;
    lastId.current = id;
    if (!id) {
      if (last) flyHome(last);
      return;
    }
    if (last) return;
    // The panel is drawn a beat after the page asks for it.
    const frame = requestAnimationFrame(() => flyToPanel(id));
    return () => cancelAnimationFrame(frame);
  }, [id]);

  return (
    <Dialog
      open={id !== null}
      onOpenChange={(open) => !open && closeBookPanel()}
      // A stray tap outside must not throw away what is being typed.
      disablePointerDismissal={editing}
    >
      <DialogPortal>
        <DialogOverlay className="duration-300 data-closed:duration-200" />
        <DialogPrimitive.Popup
          ref={popup}
          // The panel itself: no button looks chosen before the user touches anything.
          initialFocus={popup}
          data-slot="book-panel"
          className="fixed inset-y-0 right-0 z-50 flex w-full flex-col bg-background shadow-2xl shadow-scrim outline-none transition-transform duration-300 ease-page data-ending-style:translate-x-full data-ending-style:duration-200 data-starting-style:translate-x-full sm:max-w-2xl sm:border-l"
        >
          {shownId && <PanelContent key={shownId} id={shownId} editing={editing} setEditing={setEditing} />}
        </DialogPrimitive.Popup>
      </DialogPortal>
    </Dialog>
  );
}

function PanelContent({
  id,
  editing,
  setEditing,
}: {
  id: string;
  editing: boolean;
  setEditing: (editing: boolean) => void;
}) {
  const t = useTranslations("Book");
  const form = useTranslations("BookForm");
  const queryClient = useQueryClient();
  // What the list already knows shows at once; offline, it may be all there is.
  const query = useQuery({ ...bookQuery(id), placeholderData: () => findLoadedBook(queryClient, id) });
  const missing = isNotFound(query.error);
  const guard = useOfflineGuard();

  return (
    <RatingPrompt>
      <div className="flex shrink-0 items-center justify-between border-b px-4 pt-[env(safe-area-inset-top)] sm:px-6">
        <p className="text-sm font-medium text-muted-foreground">{editing ? form("editTitle") : t("panel")}</p>
        <div className="-mr-2 flex items-center py-1.5">
          {query.data && !missing && !editing && (
            <>
              <Button variant="ghost" size="touch" className="px-3 text-sm" {...guard()} onClick={() => setEditing(true)}>
                <Pencil aria-hidden />
                <span className="max-sm:sr-only">{t("edit")}</span>
              </Button>
              <DeleteBookButton book={query.data} onDeleted={closeBookPanel} />
              <span aria-hidden className="mx-1.5 h-6 w-px bg-border" />
            </>
          )}
          <DialogPrimitive.Close render={<Button variant="ghost" size="icon-touch" />}>
            <X aria-hidden />
            <span className="sr-only">{t("close")}</span>
          </DialogPrimitive.Close>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto overscroll-contain px-4 pt-6 pb-[calc(env(safe-area-inset-bottom)+2rem)] sm:px-6">
        {!missing && !query.data && <DialogTitle className="sr-only">{t("panel")}</DialogTitle>}
        {missing ? (
          <DialogTitle role="alert" className="font-sans text-base font-normal tracking-normal">
            {t("notFound")}
          </DialogTitle>
        ) : (
          <QueryView query={query} loading={t("loading")} skeleton={<BookFactsSkeleton />} error={t("loadError")} retry={t("retry")}>
            {(book) =>
              editing ? (
                <>
                  <DialogTitle className="sr-only">{form("editTitle")}</DialogTitle>
                  <EditBookForm book={book} onDone={() => setEditing(false)} />
                </>
              ) : (
                <BookFacts book={book} />
              )
            }
          </QueryView>
        )}
      </div>
    </RatingPrompt>
  );
}

/**
 * The book from the most to the least looked up: which one it is, how it
 * stands (a table of facts, each changed in place), what it is about and
 * where it is kept.
 */
function BookFacts({ book }: { book: Book }) {
  const t = useTranslations("Book");
  const form = useTranslations("BookForm");
  const status = useTranslations("BookStatus");
  const rating = useTranslations("Rating");

  return (
    <article className="flex flex-col gap-8">
      <div className={heroClass}>
        <CoverEditor book={book} className="w-full shrink-0 sm:w-48" />
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <header className="flex flex-col gap-1.5">
            <DialogTitle className="text-[1.75rem] leading-[1.1] tracking-[-0.02em] break-words">{book.title}</DialogTitle>
            <p className="text-lg text-muted-foreground italic">{book.author}</p>
          </header>
          <div className="divide-y border-y">
            {book.readingStatus && (
              <Fact label={form("readingStatus")}>
                <ReadingStatusSelect book={book} />
              </Fact>
            )}
            <Fact label={form("ownership")}>
              <OwnershipSelect book={book} />
            </Fact>
            {book.loan && (
              <Fact label={status("loanTitle")}>
                <div className="px-1.5 py-2.5">
                  <LoanLine book={{ ...book, loan: book.loan }} />
                </div>
              </Fact>
            )}
            <Fact label={rating("title")}>
              <div className="px-1.5">
                <BookRating book={book} />
              </div>
            </Fact>
          </div>
        </div>
      </div>

      <BookSummary book={book} />
      <BookCollections bookId={book.id} />

      <p className="border-t pt-4 text-sm text-muted-foreground">{t("addedOn", { date: new Date(book.createdAt) })}</p>
    </article>
  );
}

const heroClass = "flex flex-col gap-6 sm:flex-row sm:gap-7";
const factClass = "grid grid-cols-[7rem_minmax(0,1fr)] gap-x-3 py-1";

/** One line of the table: what it is, level with the first line of its value. */
function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={factClass}>
      {/* The controls name themselves, with the book's title. */}
      <p aria-hidden className="flex h-11 items-center text-sm leading-tight text-muted-foreground">
        {label}
      </p>
      <div className="flex min-w-0 flex-col justify-center">{children}</div>
    </div>
  );
}

/** The panel of a book nothing is known about yet (opened from a link). */
function BookFactsSkeleton() {
  return (
    <div className="flex flex-col gap-8">
      <div className={heroClass}>
        <Skeleton className="aspect-2/3 w-40 shrink-0 self-center rounded-cover sm:w-48 sm:self-start" />
        <div className="flex flex-1 flex-col gap-5">
          <div className="flex flex-col gap-3">
            <Skeleton className="h-7 w-11/12" />
            <Skeleton className="h-7 w-3/5" />
            <Skeleton className="h-5 w-2/5" />
          </div>
          <div className="divide-y border-y">
            {["w-24", "w-32", "w-28"].map((width, index) => (
              <div key={width} className={factClass}>
                <Skeleton delay={index * 90} className="my-3.5 h-4 w-20" />
                <Skeleton delay={index * 90} className={`my-3 h-5 ${width}`} />
              </div>
            ))}
          </div>
        </div>
      </div>
      <SummarySkeleton />
    </div>
  );
}
