import { cn } from "cn";
import { BookOpen } from "lucide-react";

import type { Book } from "@/shared/books";

/**
 * A book's cover at a 2:3 ratio, sized by `className`. Decorative: the title is
 * always shown next to it. No book has a cover yet, so it is a placeholder.
 */
export function BookCover({ className }: { book: Pick<Book, "title" | "coverUrl">; className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "flex aspect-2/3 items-center justify-center rounded-md bg-linear-to-br from-primary/20 to-accent text-primary",
        className,
      )}
    >
      <BookOpen className="size-1/3" />
    </div>
  );
}
