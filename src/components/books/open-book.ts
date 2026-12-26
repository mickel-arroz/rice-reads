"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";

import { bookParam } from "./book-panel-url";

const listeners = new Set<() => void>();
const announce = () => listeners.forEach((listener) => listener());

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
}

/**
 * The book the panel shows, if any. It reads the address itself, so the panel
 * opens with the click: `useSearchParams` only follows once Next.js has
 * rendered the whole page again, which takes long with many books. It is
 * still needed for the navigations of Next.js, which announce nothing.
 */
export function useOpenBookId(): string | null {
  const params = useSearchParams();
  useEffect(announce, [params]);
  return useSyncExternalStore(subscribe, () => new URLSearchParams(window.location.search).get(bookParam), () => null);
}

function currentUrlWith(id: string | null): string {
  const url = new URL(window.location.href);
  if (id) url.searchParams.set(bookParam, id);
  else url.searchParams.delete(bookParam);
  return url.pathname + url.search;
}

/** Opens book `id` over the current page, as a new history entry. */
export function openBookPanel(id: string): void {
  window.history.pushState({ bookPanel: true }, "", currentUrlWith(id));
  announce();
}

/** Closes the panel: back to where it was opened or, if the page opened with it, in place. */
export function closeBookPanel(): void {
  if (window.history.state?.bookPanel) return window.history.back();
  window.history.replaceState(null, "", currentUrlWith(null));
  announce();
}
