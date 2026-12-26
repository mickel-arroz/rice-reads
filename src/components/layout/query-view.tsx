"use client";

import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { useHydrated } from "@/components/query/use-hydrated";
import { Button } from "@/components/ui/button";
import { LoadingStatus } from "@/components/ui/skeleton";

/**
 * The states every screen that reads one query goes through, decided once:
 * pending → its skeleton; failed with nothing loaded → an alert (and a
 * retry, if given); otherwise `children(data)`. A failed background refresh
 * never hides data that is already on screen (README, "Cliente").
 */
export function QueryView<T>({
  query,
  loading,
  skeleton,
  error,
  retry,
  children,
}: {
  query: Pick<UseQueryResult<T>, "data" | "isPending" | "refetch">;
  /** What a screen reader hears while loading. */
  loading: string;
  /** What everybody else sees: the shape of what is coming. */
  skeleton: ReactNode;
  /** What it says when nothing could be loaded. */
  error: string;
  /** The retry button's label; without it, no button. */
  retry?: string;
  children: (data: T) => ReactNode;
}) {
  const { data, isPending, refetch } = query;
  const hydrated = useHydrated();
  if (isPending || !hydrated) {
    return (
      <>
        <LoadingStatus>{loading}</LoadingStatus>
        {skeleton}
      </>
    );
  }
  if (data === undefined) {
    return (
      <div role="alert" className="flex flex-col items-start gap-3">
        <p>{error}</p>
        {retry && (
          <Button variant="outline" size="touch" onClick={() => refetch()}>
            {retry}
          </Button>
        )}
      </div>
    );
  }
  return children(data);
}
