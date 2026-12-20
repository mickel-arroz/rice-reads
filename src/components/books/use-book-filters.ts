"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { bookFiltersToSearchParams, readBookFilters, type BookFilters } from "@/shared/book-filters";

/**
 * The library's filters, kept in the URL (`/library?status=read&sort=title`)
 * so a filtered list survives a reload and can be bookmarked or shared.
 *
 * Updates apply at once (a tapped chip shows checked right away), then replace
 * the history entry without asking the server for the page again: Next.js
 * syncs `useSearchParams` with `history.replaceState`, a bit later. The URL
 * wins when it changes some other way (e.g. a link to `/library`).
 */
export function useBookFilters() {
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const [filters, setLocalFilters] = useState(() => readBookFilters(searchParams));
  const [seenQuery, setSeenQuery] = useState(query);

  if (query !== seenQuery) {
    setSeenQuery(query);
    // Skip the stale queries Next.js reports while it catches up with our own updates.
    if (typeof window === "undefined" || window.location.search.slice(1) === query) {
      setLocalFilters(readBookFilters(searchParams));
    }
  }

  /** Applies `update` to the latest filters (the URL is always current, unlike a render's copy). */
  const setFilters = useCallback((update: (current: BookFilters) => BookFilters) => {
    const params = bookFiltersToSearchParams(update(readBookFilters(new URLSearchParams(window.location.search))));
    const next = params.toString();
    setLocalFilters(readBookFilters(params));
    window.history.replaceState(null, "", next ? `${window.location.pathname}?${next}` : window.location.pathname);
  }, []);

  return [filters, setFilters] as const;
}
