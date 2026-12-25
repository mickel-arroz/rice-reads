import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";

import { useConfirm, type ToastMessage } from "@/components/query/use-confirm";
import { apiFetch } from "@/lib/api-client";
import { bookFiltersToSearchParams, type BookFilters } from "@/shared/book-filters";
import type { Book, BookChanges, NewBook } from "@/shared/books";

/**
 * Query keys of the library. Everything about books lives under `["books"]`,
 * so invalidating `bookKeys.all` refreshes every list and detail.
 */
export const bookKeys = {
  all: ["books"] as const,
  lists: () => [...bookKeys.all, "list"] as const,
  /**
   * The books that match a filter query string (`bookFiltersToSearchParams`),
   * already canonical: equal filters give the same string, so they share an entry.
   */
  list: (query: string) => [...bookKeys.lists(), query] as const,
  detail: (id: string) => [...bookKeys.all, "detail", id] as const,
};

/** The user's books that match `filters` (all of them, newest first, by default). */
export function booksQuery(filters: BookFilters = {}) {
  const query = bookFiltersToSearchParams(filters).toString();
  return queryOptions({
    queryKey: bookKeys.list(query),
    queryFn: async () => (await apiFetch<{ books: Book[] }>(query ? `/api/books?${query}` : "/api/books")).books,
  });
}

/** One book; fails with a 404 `ApiError` if it doesn't exist (see `isNotFound`). */
export function bookQuery(id: string) {
  return queryOptions({
    queryKey: bookKeys.detail(id),
    queryFn: () => apiFetch<Book>(`/api/books/${encodeURIComponent(id)}`),
  });
}

const bookPath = (id: string) => `/api/books/${encodeURIComponent(id)}`;

/**
 * A change that answers with the saved book: the book's page shows it at once
 * (`setQueryData`), every list refetches and `confirm` builds the toast from
 * the saved book.
 */
function useBookWrite<Variables>(
  mutationFn: (variables: Variables) => Promise<Book>,
  confirm: (book: Book) => ToastMessage,
) {
  const queryClient = useQueryClient();
  const toast = useConfirm();
  return useMutation({
    mutationFn,
    onSuccess: (book) => {
      queryClient.setQueryData(bookKeys.detail(book.id), book);
      toast(confirm(book));
    },
    meta: { invalidates: [bookKeys.lists()] },
  });
}

export function useAddBook() {
  return useBookWrite(
    (book: NewBook) => apiFetch<Book>("/api/books", { method: "POST", json: book }),
    (book) => ({ key: book.ownership === "wanted" ? "wantedAdded" : "bookAdded", values: { title: book.title } }),
  );
}

export function useUpdateBook(id: string) {
  return useBookWrite(
    (changes: BookChanges) => apiFetch<Book>(bookPath(id), { method: "PATCH", json: changes }),
    () => ({ key: "bookSaved" }),
  );
}

/**
 * Deletes a book. Only the lists are invalidated, not the book itself: the
 * page that deletes it navigates away instead of refetching a missing book.
 */
export function useDeleteBook(id: string) {
  const toast = useConfirm();
  return useMutation({
    mutationFn: () => apiFetch<void>(bookPath(id), { method: "DELETE" }),
    onSuccess: () => toast({ key: "bookDeleted" }),
    meta: { invalidates: [bookKeys.lists()] },
  });
}

/**
 * Uploads `file` as the Portada of the book `bookId` (multipart field `cover`).
 * The book is given with each upload, so a book just created can get its cover.
 */
export function useReplaceCover() {
  return useBookWrite(({ bookId, file }: { bookId: string; file: File }) => {
    const form = new FormData();
    form.set("cover", file);
    return apiFetch<Book>(`${bookPath(bookId)}/cover`, { method: "PUT", body: form });
  }, () => ({ key: "coverSaved" }));
}

/** Leaves the book without a Portada. */
export function useRemoveCover(id: string) {
  return useBookWrite(() => apiFetch<Book>(`${bookPath(id)}/cover`, { method: "DELETE" }), () => ({
    key: "coverRemoved",
  }));
}
