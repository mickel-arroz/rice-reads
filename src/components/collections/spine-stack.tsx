import { cn } from "cn";

/** At most this many spines: past it, a collection just looks full. */
const maxSpines = 7;

const spineColors = ["bg-chart-1", "bg-chart-3", "bg-chart-2", "bg-chart-4", "bg-chart-5"];
const spineHeights = ["h-9", "h-7", "h-10", "h-8", "h-[2.125rem]", "h-9", "h-7"];

/**
 * A collection drawn as books on a shelf: one spine per book (up to seven),
 * each a slightly different height and shade, picked from the collection's id
 * so it always looks the same. An empty collection is an empty shelf.
 * Decorative: the count is always written next to it.
 */
export function SpineStack({ seed, count, className }: { seed: string; count: number; className?: string }) {
  const offset = hash(seed);
  const spines = Math.min(count, maxSpines);
  return (
    <div aria-hidden className={cn("flex w-14 shrink-0 flex-col", className)}>
      <div className="flex h-11 items-end gap-0.5 px-1">
      {spines === 0 ? (
        <span className="h-7 w-4 rounded-t-sm border border-dashed border-muted-foreground/40" />
      ) : (
        Array.from({ length: spines }, (_, index) => (
          <span
            key={index}
            className={cn(
              "w-1.5 rounded-t-cover",
              spineHeights[(index + offset) % spineHeights.length],
              spineColors[(index * 2 + offset) % spineColors.length],
            )}
          />
        ))
      )}
      </div>
      {/* The shelf the spines stand on. */}
      <div className="h-1 rounded-full bg-shelf" />
    </div>
  );
}

function hash(text: string): number {
  let value = 0;
  for (const char of text) value = (value * 31 + char.charCodeAt(0)) >>> 0;
  return value % 997;
}
