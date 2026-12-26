/**
 * Which book the panel shows lives in the URL (`?book=<id>`), on top of
 * whatever page is open, so "back" closes it and a reload keeps it.
 */
export const bookParam = "book";

/** The library with book `id` open: its address to share, or to go to from elsewhere. */
export const bookHref = (id: string) => `/library?${bookParam}=${encodeURIComponent(id)}`;
