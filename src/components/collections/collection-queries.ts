import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";

import { bookKeys } from "@/components/books/book-queries";
import { useConfirm } from "@/components/query/use-confirm";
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
  const toast = useConfirm();
  return useMutation({
    mutationFn: (input: CollectionInput) => apiFetch<Collection>("/api/collections", { method: "POST", json: input }),
    onSuccess: (saved) => toast({ key: "collectionCreated", values: { name: saved.name } }),
    meta: { invalidates: [collectionKeys.all] },
  });
}

export function useRenameCollection(id: string) {
  const toast = useConfirm();
  return useMutation({
    mutationFn: (input: CollectionInput) => apiFetch<Collection>(collectionPath(id), { method: "PATCH", json: input }),
    onSuccess: () => toast({ key: "collectionRenamed" }),
    meta: { invalidates: [collectionKeys.all] },
  });
}

/** Deletes a collection; its books stay, but lists filtered by it change. */
export function useDeleteCollection(id: string) {
  const toast = useConfirm();
  return useMutation({
    mutationFn: () => apiFetch<void>(collectionPath(id), { method: "DELETE" }),
    onSuccess: () => toast({ key: "collectionDeleted" }),
    meta: { invalidates: [collectionKeys.all, bookKeys.lists()] },
  });
}

export type Membership = { collectionId: string; inCollection: boolean };

/**
 * Puts a book in a collection or takes it out (`inCollection`). The collection
 * list updates from the answer; lists filtered by collection refetch.
 */
export function useSetBookInCollection(bookId: string) {
  const queryClient = useQueryClient();
  const toast = useConfirm();
  return useMutation({
    mutationFn: ({ collectionId, inCollection }: Membership) =>
      apiFetch<Collection>(`${collectionPath(collectionId)}/books/${encodeURIComponent(bookId)}`, {
        method: inCollection ? "PUT" : "DELETE",
      }),
    onSuccess: (saved, { inCollection }) => {
      queryClient.setQueryData(collectionKeys.list(), (collections: Collection[] | undefined) =>
        collections?.map((collection) => (collection.id === saved.id ? saved : collection)),
      );
      toast({ key: inCollection ? "collectionJoined" : "collectionLeft", values: { name: saved.name } });
    },
    meta: { invalidates: [collectionKeys.all, bookKeys.lists()] },
  });
}
