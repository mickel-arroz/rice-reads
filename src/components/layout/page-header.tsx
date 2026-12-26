import { cn } from "cn";
import type { ReactNode } from "react";

import { Skeleton } from "@/components/ui/skeleton";

/**
 * The top of every app screen: a large title, an optional lead line and
 * the screen's actions (right on wide screens, below on narrow ones). New
 * screens use it so titles keep one size and rhythm across the app.
 */
export function PageHeader({
  title,
  lead,
  actions,
  className,
}: {
  title: ReactNode;
  lead?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("flex flex-wrap items-end justify-between gap-x-6 gap-y-4", className)}>
      <div className="flex max-w-2xl min-w-0 flex-col gap-2">
        <h1 className="font-heading text-[2rem] leading-[1.1] font-semibold tracking-[-0.02em] md:text-[2.5rem]">
          {title}
        </h1>
        {lead && <p className="text-pretty text-muted-foreground">{lead}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-x-3 gap-y-2 max-sm:w-full max-sm:justify-center">{actions}</div>}
    </header>
  );
}

/** Its place while the page is on its way. */
export function PageHeaderSkeleton({ lead = true }: { lead?: boolean }) {
  return (
    <div className="flex flex-col gap-3 py-1">
      <Skeleton className="h-8 w-56 md:h-10 md:w-72" />
      {lead && <Skeleton className="h-4 w-64 md:w-96" />}
    </div>
  );
}
