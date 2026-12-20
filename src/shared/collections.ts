import { z } from "zod";

// The Colección contract shared by the backend, the BFF and the forms.

export const collectionLimits = { name: 80 } as const;

/** What a client sends to create or rename a collection. */
export const collectionInputSchema = z.object({
  name: z.string().trim().min(1).max(collectionLimits.name),
});
export type CollectionInput = z.output<typeof collectionInputSchema>;

/** A collection as the BFF returns it. Dates are ISO strings. */
export type Collection = {
  id: string;
  name: string;
  /** How many books it has. */
  bookCount: number;
  /** Its books' ids, most recently added first: tells a book's page which collections it is in. */
  bookIds: string[];
  createdAt: string;
  updatedAt: string;
};
