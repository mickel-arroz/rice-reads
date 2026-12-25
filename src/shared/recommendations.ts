import { z } from "zod";

import { bookLimits } from "./books";
import { categoryCodes } from "./categories";

// The recommendation contract shared by the backend, the BFF and the screens.
// The Gemini adapter derives its structured-output JSON Schema from it.

/** A book the AI suggests reading. It isn't in the library until the user adds it. */
export const recommendationSchema = z.object({
  title: z.string().trim().min(1).max(bookLimits.title).describe("The title the book is published under"),
  author: z.string().trim().min(1).max(bookLimits.author),
  /** Thema codes, one to three. */
  categories: z.array(z.enum(categoryCodes)).min(1).max(3),
  /** A short synopsis in the app's language. */
  synopsis: z.string().trim().min(1).max(bookLimits.description).describe("Two or three sentences"),
});
export type Recommendation = z.output<typeof recommendationSchema>;

/** What `POST /api/recommendations` answers with. */
export type RecommendationsResponse = { recommendations: Recommendation[] };
