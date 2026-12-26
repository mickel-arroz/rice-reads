import { z } from "zod";

import { bookLimits, type Book } from "./books";

// The recommendation contract shared by the backend, the BFF and the screens.
// The Gemini adapter derives its structured-output JSON Schema from it.

/**
 * The most characters the AI's texts take on screen. The next read shows the
 * synopsis of a book from outside followed by the reason: 400 between both.
 */
export const aiTextLimits = { summary: 300, nextRead: 400, nextReadSynopsis: 240, nextReadReason: 159 } as const;

/** A book the AI suggests reading. It isn't in the library until the user adds it. */
export const recommendationSchema = z.object({
  title: z.string().trim().min(1).max(bookLimits.title).describe("The title the book is published under"),
  author: z.string().trim().min(1).max(bookLimits.author),
  /** A short synopsis in the app's language. */
  synopsis: z.string().trim().min(1).max(2000).describe("Two or three sentences"),
});
export type Recommendation = z.output<typeof recommendationSchema>;

/** A recommendation with the Portada found for it on the internet, if any. */
export type SuggestedBook = Recommendation & { coverUrl: string | null };

/** What `POST /api/recommendations` answers with. */
export type RecommendationsResponse = { recommendations: Recommendation[] };

/**
 * What to read after the last finished book. Marking a book as read asks for
 * it; the AI answers once, and the answer is kept until the next one.
 */
export type NextRead = {
  /** The book just read. */
  finished: { id: string; title: string };
  /** What the user is reading now: the next read comes after these. */
  reading: { id: string; title: string }[];
} & (
  | {
      /** `requested`: nobody asked the AI yet; `thinking`: it is choosing; `failed`: it couldn't. */
      status: "requested" | "thinking" | "failed";
    }
  | {
      status: "ready";
      /** Why this one (and what it is about, if it came from outside), in the language it was asked in. */
      about: string;
      /** The book, if it is in the library (theirs or wanted). */
      book: Book | null;
      /** The book, if it isn't. */
      suggestion: SuggestedBook | null;
    }
);

/** What `/api/next-read` answers with; null when there's nothing to suggest. */
export type NextReadResponse = { nextRead: NextRead | null };
