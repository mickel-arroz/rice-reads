/**
 * Which book the panel shows lives in the URL (`?book=<id>`), on top of
 * whatever page is open, so "back" closes it and a reload keeps it. Next.js
 * syncs `useSearchParams` with the History API, without asking the server.
 */
const bookParam = "book";

/** The library with book `id` open: its address to share, or to go to from elsewhere. */
export const bookHref = (id: string) => `/library?${bookParam}=${encodeURIComponent(id)}`;

/** The book the panel shows, if any. */
export const openBookId = (params: URLSearchParams) => params.get(bookParam);

function currentUrlWith(id: string | null): string {
  const url = new URL(window.location.href);
  if (id) url.searchParams.set(bookParam, id);
  else url.searchParams.delete(bookParam);
  return url.pathname + url.search;
}

/** Opens book `id` over the current page, as a new history entry. */
export function openBookPanel(id: string): void {
  window.history.pushState({ bookPanel: true }, "", currentUrlWith(id));
}

/** Closes the panel: back to where it was opened or, if the page opened with it, in place. */
export function closeBookPanel(): void {
  if (window.history.state?.bookPanel) window.history.back();
  else window.history.replaceState(null, "", currentUrlWith(null));
}
