import { cn } from "cn";

/** A piece of what is loading, beating in its place. Size and shape come from `className`. */
export function Skeleton({ className, delay = 0 }: { className?: string; delay?: number }) {
  return (
    <div
      aria-hidden
      data-slot="skeleton"
      className={cn("animate-pulse rounded-sm bg-muted", className)}
      style={delay ? { animationDelay: `${delay}ms` } : undefined}
    />
  );
}

/** What a screen reader hears while the skeletons beat. */
export function LoadingStatus({ children }: { children: string }) {
  return (
    <p role="status" className="sr-only">
      {children}
    </p>
  );
}
