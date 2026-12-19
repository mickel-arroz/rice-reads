import { cn } from "cn";
import { BookOpen } from "lucide-react";

import type { Book } from "@/shared/books";

/**
 * A book's Portada at a 2:3 ratio, sized by `className`, or a placeholder for
 * a book without one. Decorative (the title is always shown next to it) unless
 * `alt` describes it.
 */
export function BookCover({
  book,
  alt,
  className,
}: {
  book: Pick<Book, "title" | "coverUrl">;
  alt?: string;
  className?: string;
}) {
  return (
    <div
      aria-hidden={alt === undefined}
      className={cn("relative aspect-2/3 overflow-hidden rounded-md shadow-sm ring-1 ring-foreground/10", className)}
    >
      {book.coverUrl ? (
        // A plain <img>: covers are already optimized WebP, served with long-lived caching.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={book.coverUrl} alt={alt ?? ""} decoding="async" className="size-full object-cover" />
      ) : (
        <CoverPlaceholder />
      )}
    </div>
  );
}

/** A clothbound book: a spine on the left and an icon on a soft gradient. */
function CoverPlaceholder() {
  return (
    <div className="flex size-full items-center justify-center bg-linear-to-br from-primary/25 via-accent to-primary/10 text-primary">
      <div className="absolute inset-y-0 left-0 w-[9%] bg-primary/15 shadow-[inset_-1px_0_0] shadow-primary/20" />
      <BookOpen className="size-1/3 opacity-80" />
    </div>
  );
}
