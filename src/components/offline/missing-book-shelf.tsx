import { cn } from "cn";

/** Spines on a shelf, by height and colour token; `null` is the gap of the missing book. */
const spines = [
  { height: "h-24", width: "w-6", color: "bg-primary" },
  { height: "h-28", width: "w-5", color: "bg-accent" },
  { height: "h-20", width: "w-7", color: "bg-primary/55" },
  null,
  { height: "h-26", width: "w-5", color: "bg-secondary-foreground/70" },
  { height: "h-22", width: "w-6", color: "bg-accent" },
] as const;

/**
 * The offline page's picture: a shelf with one book missing, the page that
 * isn't saved on this device. Decorative.
 */
export function MissingBookShelf({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("flex items-end gap-1.5 border-b-4 border-foreground/15 px-2", className)}>
      {spines.map((spine, index) =>
        spine ? (
          <div
            key={index}
            className={cn(spine.height, spine.width, spine.color, "rounded-t-sm shadow-[inset_-2px_0_0] shadow-foreground/10")}
          />
        ) : (
          <div key={index} className="h-24 w-6 rounded-t-sm border-2 border-b-0 border-dashed border-muted-foreground/50" />
        ),
      )}
    </div>
  );
}
