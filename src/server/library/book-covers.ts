import "server-only";

import { and, eq } from "drizzle-orm";

import { toCoverImage } from "@/server/covers/cover-image";
import { deleteCoverQuietly, type CoverStorage } from "@/server/covers/cover-storage";
import type { Db } from "@/server/db/client";
import { books } from "@/server/db/schema";

import { isUuid } from "./library";

export type CoverChange = { ok: true } | { ok: false; reason: "not-found" | "too-large" | "not-an-image" };

/**
 * The Portada of each book in a user's library (ADR 0003). Scoped like
 * `Library`: another user's book is `not-found`. The stored image is always
 * the optimized WebP, and an image no book points to is deleted.
 */
export type BookCovers = {
  /** Converts `upload` to a Portada and makes it the book's, deleting the previous one. */
  replace(userId: string, bookId: string, upload: Uint8Array): Promise<CoverChange>;
  /** Leaves the book without a Portada; false if the user has no such book. */
  remove(userId: string, bookId: string): Promise<boolean>;
};

export function createBookCovers(db: Db, storage: CoverStorage): BookCovers {
  const ofUsersBook = (userId: string, bookId: string) => and(eq(books.id, bookId), eq(books.userId, userId));

  /** The book's current cover key (null if none), or undefined if the user has no such book. */
  async function currentKey(userId: string, bookId: string): Promise<string | null | undefined> {
    if (!isUuid(bookId)) return undefined;
    const [row] = await db.select({ coverKey: books.coverKey }).from(books).where(ofUsersBook(userId, bookId));
    return row?.coverKey;
  }

  /** Points the book at `key`; false if it vanished meanwhile. */
  async function setKey(userId: string, bookId: string, key: string | null): Promise<boolean> {
    const updated = await db
      .update(books)
      .set({ coverKey: key, updatedAt: new Date() })
      .where(ofUsersBook(userId, bookId))
      .returning({ id: books.id });
    return updated.length > 0;
  }

  return {
    async replace(userId, bookId, upload) {
      const previousKey = await currentKey(userId, bookId);
      if (previousKey === undefined) return { ok: false, reason: "not-found" };
      const image = await toCoverImage(upload);
      if (!image.ok) return image;

      // A new key per upload keeps every stored image immutable (cacheable forever).
      const key = `${bookId}/${crypto.randomUUID()}.webp`;
      await storage.put(key, image.webp);
      if (!(await setKey(userId, bookId, key))) {
        await deleteCoverQuietly(storage, key);
        return { ok: false, reason: "not-found" };
      }
      if (previousKey) await deleteCoverQuietly(storage, previousKey);
      return { ok: true };
    },

    async remove(userId, bookId) {
      const key = await currentKey(userId, bookId);
      if (key === undefined) return false;
      if (key === null) return true;
      if (!(await setKey(userId, bookId, null))) return false;
      await deleteCoverQuietly(storage, key);
      return true;
    },
  };
}
