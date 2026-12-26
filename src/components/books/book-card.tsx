import type { CSSProperties } from "react";

import type { Book } from "@/shared/books";

import { BookCover } from "./book-cover";
import { BookLink } from "./book-link";
import { BookStatusControls } from "./book-status-controls";
import { Stars } from "./stars";

/**
 * A book in the library list: a row on the shelf, set apart by a hairline
 * rule rather than a box. The title opens the book's panel (the whole row
 * is the link's target); the status controls sit on top of it. On a phone the
 * controls take the full width under the cover, so both fit side by side.
 */
export function BookCard({ book }: { book: Book }) {
  return (
    <article className="group/card relative grid h-full grid-cols-[4.5rem_minmax(0,1fr)] gap-x-4 gap-y-3 border-t py-5 text-card-foreground outline-none focus-within:ring-3 focus-within:ring-ring/50 sm:grid-cols-[5rem_minmax(0,1fr)] sm:grid-rows-[auto_1fr]">
      <BookCover
        book={book}
        className="row-span-1 w-full self-start transition-transform duration-300 ease-page group-hover/card:-translate-y-0.5 sm:row-span-2"
      />
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-col gap-0.5">
          <h2 className="line-clamp-3 font-heading text-lg leading-tight font-semibold tracking-tight">
            <BookLink
              id={book.id}
              className="underline-offset-4 decoration-primary/50 outline-none group-hover/card:underline after:absolute after:inset-0"
            >
              {book.title}
            </BookLink>
          </h2>
          <p className="truncate text-sm text-muted-foreground italic">{book.author}</p>
        </div>
        {book.rating && <Stars stars={book.rating.stars} />}
      </div>
      <div className="relative z-10 col-span-2 sm:col-span-1 sm:col-start-2">
        <BookStatusControls book={book} compact />
      </div>
    </article>
  );
}

/** A book still loading, with the measures of its card. Decorative: the list says it is loading. */
export function BookCardSkeleton({ index }: { index: number }) {
  const bar = "animate-pulse rounded-sm bg-muted";
  return (
    <div
      aria-hidden
      data-slot="book-card-skeleton"
      // Each one starts a beat later, so the wait runs along the shelf.
      style={{ "--delay": `${(index % 6) * 90}ms` } as CSSProperties}
      className="grid h-full grid-cols-[4.5rem_minmax(0,1fr)] gap-x-4 gap-y-3 border-t py-5 *:[animation-delay:var(--delay)] sm:grid-cols-[5rem_minmax(0,1fr)] sm:grid-rows-[auto_1fr]"
    >
      <div className="aspect-2/3 w-full animate-pulse self-start rounded-cover bg-muted sm:row-span-2" />
      <div className="flex flex-col gap-2.5 pt-1">
        <div className={`${bar} h-5 w-4/5`} />
        <div className={`${bar} h-4 w-1/2`} />
      </div>
      <div className="col-span-2 flex gap-2 sm:col-span-1 sm:col-start-2">
        <div className={`${bar} h-11 flex-1 rounded-lg`} />
        <div className={`${bar} h-11 flex-1 rounded-lg`} />
      </div>
    </div>
  );
}
