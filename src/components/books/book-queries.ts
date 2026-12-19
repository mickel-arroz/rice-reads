import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api-client";
import { bookFiltersToSearchParams, readBookFilters, type BookFilters } from "@/shared/book-filters";
import type { Book, BookChanges, NewBook } from "@/shared/books";

/**
 * Query keys of the library. Everything about books lives under `["books"]`,
 * so invalidating `bookKeys.all` refreshes every list and detail.
 */
export const bookKeys = {
  all: ["books"] as const,
  lists: () => [...bookKeys.all, "list"] as const,
  /** The books that match `filters` (an object, so it never clashes with "loans"). */
  list: (filters: BookFilters) => [...bookKeys.lists(), canonicalFilters(filters)] as const,
  detail: (id: string) => [...bookKeys.all, "detail", id] as const,
  /** A list too, so whatever invalidates the lists refreshes it. */
  loans: () => [...bookKeys.lists(), "loans"] as const,
};

/** The user's books that match `filters` (all of them, newest first, by default). */
export function booksQuery(filters: BookFilters = {}) {
  const query = bookFiltersToSearchParams(filters).toString();
  return queryOptions({
    queryKey: bookKeys.list(filters),
    queryFn: async () => (await apiFetch<{ books: Book[] }>(query ? `/api/books?${query}` : "/api/books")).books,
  });
}

/** `filters` without empty values or the default order, so equal filters share a cache entry. */
function canonicalFilters(filters: BookFilters): BookFilters {
  return Object.fromEntries(
    Object.entries(readBookFilters(bookFiltersToSearchParams(filters))).filter(([, value]) => value !== undefined),
  );
}

/** The user's lent books, the longest out first. */
export function loansQuery() {
  return queryOptions({
    queryKey: bookKeys.loans(),
    queryFn: async () => (await apiFetch<{ books: Book[] }>("/api/loans")).books,
  });
}

/** One book; fails with a 404 `ApiError` if it doesn't exist (see `isNotFound`). */
export function bookQuery(id: string) {
  return queryOptions({
    queryKey: bookKeys.detail(id),
    queryFn: () => apiFetch<Book>(`/api/books/${encodeURIComponent(id)}`),
  });
}

export function useAddBook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (book: NewBook) => apiFetch<Book>("/api/books", { method: "POST", json: book }),
    onSuccess: (book) => queryClient.setQueryData(bookKeys.detail(book.id), book),
    meta: { invalidates: [bookKeys.lists()] },
  });
}

export function useUpdateBook(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (changes: BookChanges) =>
      apiFetch<Book>(`/api/books/${encodeURIComponent(id)}`, { method: "PATCH", json: changes }),
    onSuccess: (book) => queryClient.setQueryData(bookKeys.detail(book.id), book),
    meta: { invalidates: [bookKeys.lists()] },
  });
}

/**
 * Deletes a book. Only the lists are invalidated, not the book itself: the
 * page that deletes it navigates away instead of refetching a missing book.
 */
export function useDeleteBook(id: string) {
  return useMutation({
    mutationFn: () => apiFetch<void>(`/api/books/${encodeURIComponent(id)}`, { method: "DELETE" }),
    meta: { invalidates: [bookKeys.lists()] },
  });
}

/** Uploads `file` as the book's Portada (multipart field `cover`). */
export function useReplaceCover(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.set("cover", file);
      return apiFetch<Book>(`/api/books/${encodeURIComponent(id)}/cover`, { method: "PUT", body: form });
    },
    onSuccess: (book) => queryClient.setQueryData(bookKeys.detail(book.id), book),
    meta: { invalidates: [bookKeys.lists()] },
  });
}

/** Leaves the book without a Portada. */
export function useRemoveCover(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetch<Book>(`/api/books/${encodeURIComponent(id)}/cover`, { method: "DELETE" }),
    onSuccess: (book) => queryClient.setQueryData(bookKeys.detail(book.id), book),
    meta: { invalidates: [bookKeys.lists()] },
  });
}
