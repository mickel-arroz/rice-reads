import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/**
 * An empty list as an invitation to act: an icon on a bare shelf, what is
 * missing, how to fill it and (optionally) the action that does.
 */
export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
}: {
  icon: LucideIcon;
  title: ReactNode;
  body: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-2xl border border-dashed border-input bg-card/60 px-6 py-10 sm:items-center sm:px-10 sm:py-14 sm:text-center">
      <div aria-hidden className="flex flex-col items-center">
        <div className="flex size-14 items-center justify-center rounded-cover bg-primary text-primary-foreground shadow-book">
          <Icon className="size-7" />
        </div>
        <div className="mt-1 h-1 w-20 rounded-full bg-shelf" />
      </div>
      <h2 className="font-heading text-2xl font-semibold tracking-tight">{title}</h2>
      <p className="max-w-sm text-pretty text-muted-foreground">{body}</p>
      {action}
    </div>
  );
}
