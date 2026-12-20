import Link from "next/link";

import type { Book } from "@/shared/books";

import { BookCover } from "./book-cover";
import { BookStatusControls } from "./book-status-controls";
import { CategoryList } from "./category-list";

/** A book in the library list: links to its page, with its status controls on top of the link. */
export function BookCard({ book }: { book: Book }) {
  return (
    <article className="group/card relative flex h-full gap-4 rounded-2xl border bg-card p-4 text-card-foreground transition-colors focus-within:ring-3 focus-within:ring-ring/50 hover:border-primary/45">
      <BookCover
        book={book}
        className="w-20 shrink-0 self-start transition-transform duration-300 ease-page group-hover/card:-translate-y-0.5"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-col gap-0.5">
          <h2 className="line-clamp-3 font-heading text-lg leading-tight font-semibold tracking-tight">
            <Link href={`/library/${book.id}`} className="outline-none after:absolute after:inset-0">
              {book.title}
            </Link>
          </h2>
          <p className="truncate text-sm text-muted-foreground italic">{book.author}</p>
        </div>
        <CategoryList codes={book.categories} />
        <div className="relative z-10 pt-1">
          <BookStatusControls book={book} />
        </div>
      </div>
    </article>
  );
}
