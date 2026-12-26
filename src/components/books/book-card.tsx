import type { Book } from "@/shared/books";
import { Skeleton } from "@/components/ui/skeleton";

import { BookCover } from "./book-cover";
import { BookLink } from "./book-link";
import { BookStars } from "./book-rating";
import { OwnershipSelect, ReadingStatusSelect } from "./book-status-controls";

/** Every card is as tall as its cover, whatever its book: two lines of title at most and the status at the foot. */
export const bookCardClass = "flex h-full gap-4 rounded-2xl bg-card/85 px-3 py-4.5";

/** The space that sets the cards of a list apart: air, never a line. */
export const bookGridClass = "grid grid-cols-1 gap-4 md:gap-5";

/** Under the pointer the whole card grows a little, over its neighbours, and the book a little more. */
const hoverClass =
  "transition-[scale,background-color,box-shadow] duration-300 ease-page hover:z-10 hover:scale-103 hover:bg-card hover:shadow-book motion-reduce:hover:scale-100";

/**
 * A book in the library list, on a quiet surface of its own. The title opens
 * the book's panel (the whole card is the link's target, and its underline shows the keyboard's focus); the stars and the status sit on top of it.
 */
export function BookCard({ book }: { book: Book }) {
  return (
    <article className={`${bookCardClass} ${hoverClass} group/card relative isolate text-card-foreground`}>
      <BookCover
        book={book}
        className="w-30 shrink-0 self-start transition-[scale] duration-300 ease-page group-hover/card:scale-107 motion-reduce:group-hover/card:scale-100"
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <h2 title={book.title} className="line-clamp-2 font-heading text-lg leading-6 font-semibold tracking-tight">
          <BookLink
            id={book.id}
            className="underline-offset-4 decoration-primary/50 transition-colors outline-none group-hover/card:text-primary focus-visible:text-primary focus-visible:underline after:absolute after:inset-0"
          >
            {book.title}
          </BookLink>
        </h2>
        <p className="truncate text-sm text-muted-foreground italic">{book.author}</p>
        <BookStars book={book} />
        <div className="relative z-10 mt-auto divide-y">
          {book.readingStatus && <ReadingStatusSelect book={book} />}
          <OwnershipSelect book={book} showBorrower />
        </div>
      </div>
    </article>
  );
}

/** A book still loading, with the measures of its card. */
export function BookCardSkeleton({ index = 0 }: { index?: number }) {
  // Each one starts a beat later, so the wait runs along the shelf.
  const delay = (index % 6) * 90;
  return (
    <div aria-hidden data-slot="book-card-skeleton" className={bookCardClass}>
      <Skeleton delay={delay} className="aspect-2/3 w-30 shrink-0 self-start rounded-cover" />
      <div className="flex flex-1 flex-col gap-2.5 pt-1">
        <Skeleton delay={delay} className="h-5 w-4/5" />
        <Skeleton delay={delay} className="h-4 w-1/2" />
        <Skeleton delay={delay} className="h-4 w-24" />
        <div className="mt-auto flex flex-col gap-3 pb-1.5">
          <Skeleton delay={delay} className="h-5 w-3/4" />
          <Skeleton delay={delay} className="h-5 w-2/3" />
        </div>
      </div>
    </div>
  );
}
