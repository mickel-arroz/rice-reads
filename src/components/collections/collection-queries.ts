import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";

import { bookKeys } from "@/components/books/book-queries";
import { apiFetch } from "@/lib/api-client";
import type { Collection, CollectionInput } from "@/shared/collections";

/** Query keys of the Colecciones: everything lives under `["collections"]`. */
export const collectionKeys = {
  all: ["collections"] as const,
  list: () => [...collectionKeys.all, "list"] as const,
};

/** The user's collections, by name, with their books' ids and counts. */
export function collectionsQuery() {
  return queryOptions({
    queryKey: collectionKeys.list(),
    queryFn: async () => (await apiFetch<{ collections: Collection[] }>("/api/collections")).collections,
  });
}

const collectionPath = (id: string) => `/api/collections/${encodeURIComponent(id)}`;

export function useCreateCollection() {
  return useMutation({
    mutationFn: (input: CollectionInput) => apiFetch<Collection>("/api/collections", { method: "POST", json: input }),
    meta: { invalidates: [collectionKeys.all], toast: "collectionCreated" },
  });
}

export function useRenameCollection(id: string) {
  return useMutation({
    mutationFn: (input: CollectionInput) => apiFetch<Collection>(collectionPath(id), { method: "PATCH", json: input }),
    meta: { invalidates: [collectionKeys.all], toast: "collectionRenamed" },
  });
}

/** Deletes a collection; its books stay, but lists filtered by it change. */
export function useDeleteCollection(id: string) {
  return useMutation({
    mutationFn: () => apiFetch<void>(collectionPath(id), { method: "DELETE" }),
    meta: { invalidates: [collectionKeys.all, bookKeys.lists()], toast: "collectionDeleted" },
  });
}

export type Membership = { collectionId: string; inCollection: boolean };

/**
 * Puts a book in a collection or takes it out (`inCollection`). The collection
 * list updates from the answer; lists filtered by collection refetch.
 */
export function useSetBookInCollection(bookId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ collectionId, inCollection }: Membership) =>
      apiFetch<Collection>(`${collectionPath(collectionId)}/books/${encodeURIComponent(bookId)}`, {
        method: inCollection ? "PUT" : "DELETE",
      }),
    onSuccess: (saved) =>
      queryClient.setQueryData(collectionKeys.list(), (collections: Collection[] | undefined) =>
        collections?.map((collection) => (collection.id === saved.id ? saved : collection)),
      ),
    meta: { invalidates: [collectionKeys.all, bookKeys.lists()] },
  });
}
