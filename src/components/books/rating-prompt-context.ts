"use client";

import { createContext } from "react";

import type { Book } from "@/shared/books";

/**
 * Opens the rating dialog for a book. `justFinished`: the user has just marked
 * it as read or abandoned, so the next read is chosen once they rate it or skip.
 */
export type PromptRating = (book: Book, options?: { justFinished?: boolean }) => void;

/** The nearest `RatingPrompt`; without one, nobody asks. */
export const RatingPromptContext = createContext<PromptRating>(() => {});
