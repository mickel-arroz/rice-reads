import { queryOptions, useMutation, useMutationState, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

import { bookKeys, useWriteSummary } from "@/components/books/book-queries";
import { useConfirm } from "@/components/query/use-confirm";
import { apiFetch } from "@/lib/api-client";
import type { Book } from "@/shared/books";
import type { NextReadResponse } from "@/shared/recommendations";

/** Under the lists of books: any change to a book may change what comes next. */
const nextReadKey = [...bookKeys.lists(), "next-read"] as const;
const chooseKey = ["next-read", "choose"] as const;

/** What to read next, as last chosen. Reading it never asks the AI. */
export const nextReadQuery = queryOptions({
  queryKey: nextReadKey,
  queryFn: async () => (await apiFetch<NextReadResponse>("/api/next-read")).nextRead,
  // Another tab or device may have asked the AI: look for its answer soon.
  refetchInterval: ({ state }) => (state.data?.status === "thinking" ? 3_000 : 30_000),
});

/**
 * Has the AI choose the next read. The server only asks it if a book was
 * marked as read since the last answer (or the last try failed), so calling
 * this never spends quota twice for the same book.
 */
export function useChooseNextRead(): () => void {
  const queryClient = useQueryClient();
  return useCallback(() => {
    const mutation = queryClient.getMutationCache().build(queryClient, {
      mutationKey: chooseKey,
      mutationFn: () => apiFetch<NextReadResponse>("/api/next-read", { method: "POST" }),
      onSuccess: ({ nextRead }: NextReadResponse) => queryClient.setQueryData(nextReadKey, nextRead),
    });
    mutation.execute(undefined).catch(() => void queryClient.invalidateQueries({ queryKey: nextReadKey }));
  }, [queryClient]);
}

/** Whether this tab is waiting for the AI to choose. */
export function useIsChoosingNextRead(): boolean {
  return useMutationState({ filters: { mutationKey: chooseKey, status: "pending" } }).length > 0;
}

/** Adds the suggested book to the library, as wanted, and has its Resumen IA written. */
export function useAddNextRead() {
  const queryClient = useQueryClient();
  const toast = useConfirm();
  const writeSummary = useWriteSummary();
  return useMutation({
    mutationFn: () => apiFetch<Book>("/api/next-read/book", { method: "POST" }),
    onSuccess: (book) => {
      queryClient.setQueryData(bookKeys.detail(book.id), book);
      void queryClient.invalidateQueries({ queryKey: bookKeys.pages() });
      toast({ key: "wantedAdded", values: { title: book.title } });
      writeSummary(book.id);
    },
    meta: { invalidates: [bookKeys.lists()] },
  });
}
