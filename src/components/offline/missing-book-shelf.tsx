import { cn } from "cn";

/**
 * Spines on a shelf, by height, width and colour token (the cyanotype cloths
 * of `BookCover`); `null` is the gap of the missing book.
 */
const spines = [
  { height: "h-24", width: "w-7", color: "bg-primary" },
  { height: "h-28", width: "w-6", color: "bg-accent-foreground" },
  { height: "h-20", width: "w-8", color: "bg-chart-3" },
  null,
  { height: "h-26", width: "w-6", color: "bg-secondary-foreground" },
  { height: "h-22", width: "w-7", color: "bg-primary/75" },
] as const;

/**
 * The offline page's picture: a shelf with one book missing, the page that
 * isn't saved on this device. Decorative.
 */
export function MissingBookShelf({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("flex w-60 flex-col", className)}>
      <div className="flex items-end gap-1 px-3">
        {spines.map((spine, index) =>
          spine ? (
            <div
              key={index}
              className={cn(
                spine.height,
                spine.width,
                spine.color,
                // Two gilt bands across the spine, like a cloth binding.
                "rounded-t-[2px] bg-[linear-gradient(transparent_14%,rgb(255_255_255/0.28)_14%_16%,transparent_16%_80%,rgb(255_255_255/0.28)_80%_82%,transparent_82%)] shadow-book",
              )}
            />
          ) : (
            <div
              key={index}
              className="mx-1 h-24 w-7 rounded-t-[2px] border-2 border-b-0 border-dashed border-primary/55"
            />
          ),
        )}
      </div>
      <div className="h-2 rounded-sm bg-shelf" />
    </div>
  );
}
