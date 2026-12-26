import "server-only";

import { z } from "zod";

/** Looks for a book's Portada on the internet: an AI makes image links up. It never throws. */
export type CoverFinder = {
  /** The address of the book's cover, or null if none turns up. */
  find(book: { title: string; author: string }): Promise<string | null>;
  /** The image at an address `find` gave, or null if it can't be fetched. */
  download(url: string): Promise<Uint8Array | null>;
};

/** Finds nothing: the app draws its own binding for a book without a Portada. */
export const noCoverFinder: CoverFinder = {
  find: async () => null,
  download: async () => null,
};

const searchAnswer = z.object({ docs: z.array(z.object({ cover_i: z.number().int().positive().optional() })) });

const coversOrigin = "https://covers.openlibrary.org";
const timeoutMs = 5_000;

/** Open Library: free, without a key or an account. It is only told the title and the author. */
export function createOpenLibraryCoverFinder(fetcher: typeof fetch = fetch): CoverFinder {
  async function get(url: string): Promise<Response | null> {
    try {
      const response = await fetcher(url, { signal: AbortSignal.timeout(timeoutMs) });
      return response.ok ? response : null;
    } catch (error) {
      console.error("[cover-finder]", error);
      return null;
    }
  }

  return {
    async find({ title, author }) {
      const query = new URLSearchParams({ title, author, fields: "cover_i", limit: "5" });
      const response = await get(`https://openlibrary.org/search.json?${query}`);
      const answer = searchAnswer.safeParse(await response?.json().catch(() => null));
      const cover = answer.data?.docs.find((doc) => doc.cover_i)?.cover_i;
      return cover ? `${coversOrigin}/b/id/${cover}-L.jpg` : null;
    },

    async download(url) {
      if (new URL(url).origin !== coversOrigin) return null;
      const response = await get(url);
      const image = await response?.arrayBuffer().catch(() => null);
      return image ? new Uint8Array(image) : null;
    },
  };
}

/** `COVER_FINDER`: `openlibrary` (the default on Vercel) or `none` (the default elsewhere, so tests need no network). */
export function coverFinderFromEnv(env: Record<string, string | undefined>): CoverFinder {
  const choice = env.COVER_FINDER || (env.VERCEL ? "openlibrary" : "none");
  if (choice === "none") return noCoverFinder;
  if (choice === "openlibrary") return createOpenLibraryCoverFinder();
  throw new Error(`Unknown COVER_FINDER "${choice}": use "openlibrary" or "none".`);
}
