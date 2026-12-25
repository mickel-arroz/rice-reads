import Link from "next/link";

import type { Book } from "@/shared/books";

import { BookCover } from "./book-cover";
import { BookStatusControls } from "./book-status-controls";
import { CategoryList } from "./category-list";

/**
 * A book in the library list: a row on the shelf, set apart by a hairline
 * rule rather than a box. The title links to the book's page (the whole row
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
            <Link
              href={`/library/${book.id}`}
              className="underline-offset-4 decoration-primary/50 outline-none group-hover/card:underline after:absolute after:inset-0"
            >
              {book.title}
            </Link>
          </h2>
          <p className="truncate text-sm text-muted-foreground italic">{book.author}</p>
        </div>
        <CategoryList codes={book.categories} />
      </div>
      <div className="relative z-10 col-span-2 sm:col-span-1 sm:col-start-2">
        <BookStatusControls book={book} compact />
      </div>
    </article>
  );
}
