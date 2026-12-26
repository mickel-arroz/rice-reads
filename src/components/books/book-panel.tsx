"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { BookCollections } from "@/components/collections/book-collections";
import { QueryView } from "@/components/layout/query-view";
import { useOfflineGuard } from "@/components/offline/offline-guard";
import { Button } from "@/components/ui/button";
import { Dialog, DialogOverlay, DialogPortal, DialogTitle } from "@/components/ui/dialog";
import { isNotFound } from "@/lib/api-client";
import type { Book } from "@/shared/books";

import { EditBookForm } from "./book-editors";
import { closeBookPanel, openBookId } from "./book-panel-url";
import { bookQuery, findLoadedBook } from "./book-queries";
import { BookRating } from "./book-rating";
import { BookStatusControls } from "./book-status-controls";
import { BookSummary } from "./book-summary";
import { CoverEditor } from "./cover-editor";
import { DeleteBookButton } from "./delete-book-button";
import { RatingPrompt } from "./rating-prompt";

/**
 * A book's details over the page they were opened from: a sheet that slides in
 * from the right. The URL says which book (`book-panel-url.ts`). Mounted once
 * for every private page.
 */
export function BookPanel() {
  const id = openBookId(useSearchParams());
  // The last book stays while the sheet slides out.
  const [shownId, setShownId] = useState(id);
  const [editing, setEditing] = useState(false);
  if (id && id !== shownId) {
    setShownId(id);
    setEditing(false);
  }
  if (!id && editing) setEditing(false);

  return (
    <Dialog
      open={id !== null}
      onOpenChange={(open) => !open && closeBookPanel()}
      // A stray tap outside must not throw away what is being typed.
      disablePointerDismissal={editing}
    >
      <DialogPortal>
        <DialogOverlay className="duration-300" />
        <DialogPrimitive.Popup
          data-slot="book-panel"
          className="fixed inset-y-0 right-0 z-50 flex w-full flex-col bg-background shadow-2xl shadow-scrim outline-none transition-transform duration-300 ease-page data-ending-style:translate-x-full data-starting-style:translate-x-full sm:max-w-xl sm:border-l"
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

  return (
    <RatingPrompt>
      <div className="flex shrink-0 items-center justify-between border-b px-4 pt-[env(safe-area-inset-top)] sm:px-6">
        <p className="text-sm font-medium text-muted-foreground">{editing ? form("editTitle") : t("panel")}</p>
        <DialogPrimitive.Close render={<Button variant="ghost" size="icon-touch" className="my-1.5 -mr-2" />}>
          <X aria-hidden />
          <span className="sr-only">{t("close")}</span>
        </DialogPrimitive.Close>
      </div>
      <div className="flex-1 overflow-y-auto overscroll-contain px-4 pt-6 pb-[calc(env(safe-area-inset-bottom)+2rem)] sm:px-6">
        {!missing && !query.data && <DialogTitle className="sr-only">{t("panel")}</DialogTitle>}
        {missing ? (
          <DialogTitle role="alert" className="font-sans text-base font-normal tracking-normal">
            {t("notFound")}
          </DialogTitle>
        ) : (
          <QueryView query={query} loading={t("loading")} error={t("loadError")} retry={t("retry")}>
            {(book) =>
              editing ? (
                <>
                  <DialogTitle className="sr-only">{form("editTitle")}</DialogTitle>
                  <EditBookForm book={book} onDone={() => setEditing(false)} />
                </>
              ) : (
                <BookFacts book={book} onEdit={() => setEditing(true)} />
              )
            }
          </QueryView>
        )}
      </div>
    </RatingPrompt>
  );
}

function BookFacts({ book, onEdit }: { book: Book; onEdit: () => void }) {
  const t = useTranslations("Book");
  const guard = useOfflineGuard();

  return (
    <article className="flex flex-col gap-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:gap-7">
        <CoverEditor book={book} className="w-full shrink-0 sm:w-44" />
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <header className="flex flex-col gap-1.5">
            <DialogTitle className="text-[1.75rem] leading-[1.1] tracking-[-0.02em] break-words">{book.title}</DialogTitle>
            <p className="text-lg text-muted-foreground italic">{book.author}</p>
          </header>
          <BookStatusControls book={book} />
          <BookRating book={book} />
        </div>
      </div>

      <BookSummary book={book} />
      <BookCollections bookId={book.id} />

      <footer className="flex flex-wrap items-center gap-3 border-t pt-5">
        <Button variant="outline" size="touch" {...guard()} onClick={onEdit}>
          <Pencil aria-hidden />
          {t("edit")}
        </Button>
        <DeleteBookButton book={book} onDeleted={closeBookPanel} />
        <p className="text-sm text-muted-foreground sm:ml-auto">{t("addedOn", { date: new Date(book.createdAt) })}</p>
      </footer>
    </article>
  );
}
