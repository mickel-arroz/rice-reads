"use client";

import type { UseMutationResult } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { ApiError } from "@/lib/api-client";
import { collectionInputSchema, type Collection, type CollectionInput } from "@/shared/collections";

/** What went wrong saving a name, as a `Collections` message key. */
export type NameError = "nameRequired" | "nameTooLong" | "nameTaken" | "saveError";

/**
 * The state of a form that saves a collection's name (create or rename):
 * the name as typed, its error (cleared as soon as the user types), and a
 * submit that validates like the BFF before saving, then calls `onSaved`.
 */
export function useCollectionNameForm(
  mutation: UseMutationResult<Collection, Error, CollectionInput>,
  { initialName = "", onSaved }: { initialName?: string; onSaved: () => void },
) {
  const [name, setNameState] = useState(initialName);
  const [error, setError] = useState<NameError | null>(null);

  function setName(next: string) {
    setNameState(next);
    setError(null);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const invalid = nameError(name);
    if (invalid) return setError(invalid);
    mutation.mutate({ name: name.trim() }, { onSuccess: onSaved, onError: (failure) => setError(saveErrorOf(failure)) });
  }

  return { name, setName, error, submit };
}

function nameError(name: string): NameError | null {
  if (collectionInputSchema.safeParse({ name }).success) return null;
  return name.trim() ? "nameTooLong" : "nameRequired";
}

function saveErrorOf(error: unknown): NameError {
  return error instanceof ApiError && error.code === "COLLECTION_NAME_TAKEN" ? "nameTaken" : "saveError";
}
