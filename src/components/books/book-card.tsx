import Link from "next/link";

import type { Book } from "@/shared/books";

import { BookCover } from "./book-cover";
import { BookStatusControls } from "./book-status-controls";
import { CategoryList } from "./category-list";

/** A book in the library list: links to its page, with its status controls on top of the link. */
export function BookCard({ book }: { book: Book }) {
  return (
    <article className="relative flex gap-3 rounded-xl border bg-card p-3 text-card-foreground transition-colors focus-within:ring-3 focus-within:ring-ring/50 hover:border-primary/50">
      <BookCover book={book} className="w-16 shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <h2 className="font-heading leading-snug font-semibold">
          <Link href={`/library/${book.id}`} className="outline-none after:absolute after:inset-0">
            {book.title}
          </Link>
        </h2>
        <p className="truncate text-sm text-muted-foreground">{book.author}</p>
        <CategoryList codes={book.categories} />
        <div className="relative z-10 mt-1">
          <BookStatusControls book={book} />
        </div>
      </div>
    </article>
  );
}
