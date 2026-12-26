import {
  infiniteQueryOptions,
  queryOptions,
  useMutation,
  useMutationState,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from "@tanstack/react-query";
import { useCallback, useContext } from "react";

import { useConfirm, type ToastMessage } from "@/components/query/use-confirm";
import { apiFetch } from "@/lib/api-client";
import { bookFiltersToSearchParams, type BookFilters } from "@/shared/book-filters";
import { canBeRated, type Book, type BookChanges, type BookPage, type NewBook } from "@/shared/books";

import { gildCover } from "./book-flight";
import { RatingPromptContext } from "./rating-prompt-context";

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
  /**
   * The library in batches, by the same query string. Apart from `lists`: a
   * change refetches every batch loaded, so nobody waits for them.
   */
  pages: () => [...bookKeys.all, "pages"] as const,
  page: (query: string) => [...bookKeys.pages(), query] as const,
  authors: () => [...bookKeys.lists(), "authors"] as const,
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

/** How many books a batch brings: a multiple of every column count of the grid. */
export const bookPageSize = 24;

const pollIntervalMs = 30_000;

/** The user's books that match `filters`, a batch at a time as the page scrolls. */
export function bookPagesQuery(filters: BookFilters) {
  const query = bookFiltersToSearchParams(filters).toString();
  return infiniteQueryOptions({
    queryKey: bookKeys.page(query),
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams(query);
      params.set("limit", String(bookPageSize));
      if (pageParam) params.set("cursor", pageParam);
      return apiFetch<BookPage>(`/api/books?${params}`);
    },
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    // Refreshing asks for every loaded batch again, so the more there are the less often.
    refetchInterval: ({ state }) => pollIntervalMs * Math.max(1, state.data?.pages.length ?? 1),
  });
}

/** The distinct authors of the whole library, alphabetically. */
export function authorsQuery() {
  return queryOptions({
    queryKey: bookKeys.authors(),
    queryFn: async () => (await apiFetch<{ authors: string[] }>("/api/books/authors")).authors,
  });
}

/** One book; fails with a 404 `ApiError` if it doesn't exist (see `isNotFound`). */
export function bookQuery(id: string) {
  return queryOptions({
    queryKey: bookKeys.detail(id),
    queryFn: () => apiFetch<Book>(`/api/books/${encodeURIComponent(id)}`),
    // While the AI writes its summary (asked from another tab or device), look for it soon.
    refetchInterval: ({ state }) => (state.data?.summaryPending ? 3_000 : pollIntervalMs),
  });
}

const bookPath = (id: string) => `/api/books/${encodeURIComponent(id)}`;

/** The book `id` as any loaded list has it, to show it at once (or offline) before its own query answers. */
export function findLoadedBook(queryClient: QueryClient, id: string): Book | undefined {
  const pages = queryClient.getQueriesData<InfiniteData<BookPage>>({ queryKey: bookKeys.pages() });
  const lists = queryClient.getQueriesData<unknown>({ queryKey: bookKeys.lists() });
  const books = [
    ...pages.flatMap(([, data]) => data?.pages.flatMap((page) => page.books) ?? []),
    // Under `lists` there are also the authors, which are names.
    ...lists.flatMap(([, data]) => (Array.isArray(data) ? (data as (Book | string)[]) : [])),
  ];
  return books.find((book): book is Book => typeof book === "object" && book.id === id);
}

/** Puts the saved `book` in every loaded batch at once; `null` takes book `id` out. Then refreshes them. */
function updateBookPages(queryClient: QueryClient, id: string, book: Book | null) {
  queryClient.setQueriesData<InfiniteData<BookPage>>({ queryKey: bookKeys.pages() }, (data) => {
    if (!data?.pages.some((page) => page.books.some((other) => other.id === id))) return data;
    return {
      ...data,
      pages: data.pages.map((page) => ({
        ...page,
        books: page.books.flatMap((other) => (other.id !== id ? other : (book ?? []))),
        total: book ? page.total : page.total - 1,
        libraryTotal: book ? page.libraryTotal : page.libraryTotal - 1,
      })),
    };
  });
  void queryClient.invalidateQueries({ queryKey: bookKeys.pages() });
}

/**
 * A change that answers with the saved book: the book's panel and the library
 * show it at once, every list refetches and `confirm` builds the toast from
 * the saved book. `then` runs last.
 */
function useBookWrite<Variables>(
  mutationFn: (variables: Variables) => Promise<Book>,
  confirm: (book: Book, variables: Variables) => ToastMessage,
  then?: (book: Book, variables: Variables) => void,
) {
  const queryClient = useQueryClient();
  const toast = useConfirm();
  return useMutation({
    mutationFn,
    onSuccess: (book, variables) => {
      queryClient.setQueryData(bookKeys.detail(book.id), book);
      updateBookPages(queryClient, book.id, book);
      toast(confirm(book, variables));
      then?.(book, variables);
    },
    meta: { invalidates: [bookKeys.lists()] },
  });
}

type SummarizedBook = Pick<Book, "id" | "title" | "author">;

/** A summary is of a title and an author: with others, it is another request. */
const summaryMutationKey = ({ id, title, author }: SummarizedBook) => [...bookKeys.all, "summary", id, title, author];

/**
 * Has the AI write a book's Resumen IA, unless this tab already asked. It is
 * tied to the book and not to the component that asks: the form that adds a
 * book is gone before it is written.
 */
export function useWriteSummary(): (book: SummarizedBook) => void {
  const queryClient = useQueryClient();
  return useCallback(
    (book) => {
      const mutationKey = summaryMutationKey(book);
      const cache = queryClient.getMutationCache();
      if (cache.find({ mutationKey, exact: true })) return;
      const mutation = cache.build(queryClient, {
        mutationKey,
        mutationFn: () => apiFetch<Book>(`${bookPath(book.id)}/summary`, { method: "POST" }),
        onSuccess: (written: Book) => queryClient.setQueryData(bookKeys.detail(book.id), written),
        // Remembered while the app is open: a book the AI failed with isn't asked again and again.
        gcTime: Infinity,
      });
      // Its failure is shown in the book's panel (`useSummaryRequest`).
      mutation.execute(undefined).catch(() => {});
    },
    [queryClient],
  );
}

/** How this tab's request of a book's Resumen IA is going; null if it made none. */
export function useSummaryRequest(book: SummarizedBook): { pending: boolean; error: Error | null } | null {
  const requests = useMutationState({
    filters: { mutationKey: summaryMutationKey(book), exact: true },
    select: ({ state }) => ({ pending: state.status === "pending", error: state.error }),
  });
  return requests.at(-1) ?? null;
}

/** Adds a book and has its Resumen IA written. */
export function useAddBook() {
  const writeSummary = useWriteSummary();
  return useBookWrite(
    (book: NewBook) => apiFetch<Book>("/api/books", { method: "POST", json: book }),
    (book) => ({ key: book.ownership === "wanted" ? "wantedAdded" : "bookAdded", values: { title: book.title } }),
    writeSummary,
  );
}

/** The toast of an edit: the rating and the loan have their own. */
function savedKey({ rating, loan }: BookChanges): ToastMessage["key"] {
  if (rating !== undefined) return rating ? "ratingSaved" : "ratingRemoved";
  return loan ? "loanSaved" : "bookSaved";
}

/** Edits a book. Finishing it (read or abandoned, when it wasn't) asks the user to rate it. */
export function useUpdateBook({ id, readingStatus }: Pick<Book, "id"> & Partial<Pick<Book, "readingStatus">>) {
  const promptRating = useContext(RatingPromptContext);
  return useBookWrite(
    (changes: BookChanges) => apiFetch<Book>(bookPath(id), { method: "PATCH", json: changes }),
    (_book, changes) => ({ key: savedKey(changes) }),
    (book, changes) => {
      const finished = changes.readingStatus && changes.readingStatus !== readingStatus && canBeRated(book.readingStatus);
      if (!finished) return;
      if (book.readingStatus === "read") gildCover(book.id);
      promptRating(book, { justFinished: true });
    },
  );
}

/**
 * Deletes a book. Only the lists are invalidated, not the book itself: the
 * panel that deletes it closes instead of refetching a missing book.
 */
export function useDeleteBook(id: string) {
  const queryClient = useQueryClient();
  const toast = useConfirm();
  return useMutation({
    mutationFn: () => apiFetch<void>(bookPath(id), { method: "DELETE" }),
    onSuccess: () => {
      updateBookPages(queryClient, id, null);
      toast({ key: "bookDeleted" });
    },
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
