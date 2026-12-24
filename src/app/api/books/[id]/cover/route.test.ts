import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { MemoryCoverStorage } from "@/server/covers/cover-storage";
import type { Book } from "@/shared/books";
import { coverLimits } from "@/shared/covers";
import { jsonRequest, routeContext, startTestBff, type TestBff } from "@test/bff";

import { DELETE as deleteBookRoute, GET as getBookRoute } from "../route";
import { DELETE, PUT } from "./route";

let bff: TestBff;
let storage: MemoryCoverStorage;
beforeAll(async () => {
  bff = await startTestBff();
  storage = bff.coverStorage as MemoryCoverStorage;
});
afterAll(() => bff.close());

const coverPath = (id: string) => `/api/books/${id}/cover`;

async function getBook(headers: Headers, id: string): Promise<Book> {
  return (await getBookRoute(jsonRequest("GET", `/api/books/${id}`, { headers }), routeContext({ id }))).json();
}

function photo(width = 1200, height = 1800) {
  return sharp({ create: { width, height, channels: 3, background: "#14b8a6" } }).jpeg().toBuffer();
}

function putCover(headers: Headers, id: string, file: Blob | string | null, filename = "cover.jpg") {
  const form = new FormData();
  if (file instanceof Blob) form.set("cover", file, filename);
  else if (file !== null) form.set("cover", file);
  return PUT(new Request(new URL(coverPath(id), "http://localhost"), { method: "PUT", headers, body: form }), routeContext({ id }));
}

function deleteCover(headers: Headers, id: string) {
  return DELETE(jsonRequest("DELETE", coverPath(id), { headers }), routeContext({ id }));
}

/** The stored image behind a cover URL of the in-memory storage. */
function storedImage(url: string | null) {
  return url ? storage.read(url.replace("/api/covers/", "")) : undefined;
}

describe("PUT /api/books/:id/cover", () => {
  it("stores the image as a normalized WebP and returns the book with its cover URL", async () => {
    const { user, headers } = await bff.signUp();
    const book = await bff.addBook(user);

    const response = await putCover(headers, book.id, new Blob([await photo()], { type: "image/jpeg" }));

    expect(response.status).toBe(200);
    const updated: Book = await response.json();
    expect(updated.coverUrl).toMatch(/^\/api\/covers\/.+\.webp$/);
    expect(await getBook(headers, book.id)).toEqual(updated);
    const stored = storedImage(updated.coverUrl);
    expect(stored && (await sharp(stored).metadata())).toMatchObject({ format: "webp", width: 800 });
  });

  it("judges the file by its content, not its name or type", async () => {
    const { user, headers } = await bff.signUp();
    const book = await bff.addBook(user);

    const disguised = new Blob(["just some text"], { type: "image/jpeg" });
    const response = await putCover(headers, book.id, disguised, "photo.jpg");

    expect(response.status).toBe(415);
    expect(await response.json()).toEqual({ error: { code: "UNSUPPORTED_IMAGE", message: expect.any(String) } });
    expect((await getBook(headers, book.id)).coverUrl).toBeNull();
  });

  it("refuses a file over 4 MB with 413", async () => {
    const { user, headers } = await bff.signUp();
    const book = await bff.addBook(user);

    const response = await putCover(headers, book.id, new Blob([new Uint8Array(coverLimits.maxBytes + 1)]));

    expect(response.status).toBe(413);
    expect((await response.json()).error.code).toBe("FILE_TOO_LARGE");
  });

  it.each([
    ["no file", null],
    ["a text field instead of a file", "cover.jpg"],
  ])("answers 400 for %s", async (_case, file) => {
    const { user, headers } = await bff.signUp();
    const book = await bff.addBook(user);

    expect((await putCover(headers, book.id, file)).status).toBe(400);
  });

  it("answers 400 for a body that isn't multipart", async () => {
    const { user, headers } = await bff.signUp();
    const book = await bff.addBook(user);

    const response = await PUT(
      jsonRequest("PUT", coverPath(book.id), { headers, json: { cover: "x" } }),
      routeContext({ id: book.id }),
    );

    expect(response.status).toBe(400);
  });

  it("deletes the previous image when the cover is replaced", async () => {
    const { user, headers } = await bff.signUp();
    const book = await bff.addBook(user);
    const first: Book = await (await putCover(headers, book.id, new Blob([await photo()]))).json();

    const second: Book = await (await putCover(headers, book.id, new Blob([await photo(400, 600)]))).json();

    expect(second.coverUrl).not.toBe(first.coverUrl);
    expect(storedImage(second.coverUrl)).toBeDefined();
    expect(storedImage(first.coverUrl)).toBeUndefined();
  });

  it("keeps only the winning image when two uploads race", async () => {
    const { user, headers } = await bff.signUp();
    const book = await bff.addBook(user);

    const uploads: Book[] = await Promise.all(
      [photo(), photo(400, 600)].map(async (image) => (await putCover(headers, book.id, new Blob([await image]))).json()),
    );

    const { coverUrl } = await getBook(headers, book.id);
    expect(uploads.map((upload) => upload.coverUrl)).toContain(coverUrl);
    expect(storedImage(coverUrl)).toBeDefined();
    const loser = uploads.find((upload) => upload.coverUrl !== coverUrl)!;
    expect(storedImage(loser.coverUrl)).toBeUndefined();
  });

  it("answers 404 for another user's book and leaves it untouched", async () => {
    const owner = await bff.signUp();
    const intruder = await bff.signUp();
    const book = await bff.addBook(owner.user);

    expect((await putCover(intruder.headers, book.id, new Blob([await photo()]))).status).toBe(404);
    expect((await putCover(intruder.headers, "not-a-uuid", new Blob([await photo()]))).status).toBe(404);
    expect((await getBook(owner.headers, book.id)).coverUrl).toBeNull();
  });

  it("answers 401 without a session", async () => {
    expect((await putCover(new Headers(), crypto.randomUUID(), new Blob([await photo()]))).status).toBe(401);
  });
});

describe("DELETE /api/books/:id/cover", () => {
  it("removes the cover and its image", async () => {
    const { user, headers } = await bff.signUp();
    const book = await bff.addBook(user);
    const withCover: Book = await (await putCover(headers, book.id, new Blob([await photo()]))).json();

    const response = await deleteCover(headers, book.id);

    expect(response.status).toBe(200);
    expect((await response.json()).coverUrl).toBeNull();
    expect((await getBook(headers, book.id)).coverUrl).toBeNull();
    expect(storedImage(withCover.coverUrl)).toBeUndefined();
  });

  it("is a no-op for a book without a cover", async () => {
    const { user, headers } = await bff.signUp();
    const book = await bff.addBook(user);

    const response = await deleteCover(headers, book.id);

    expect(response.status).toBe(200);
    expect((await response.json()).coverUrl).toBeNull();
  });

  it("answers 404 for another user's book and keeps its cover", async () => {
    const owner = await bff.signUp();
    const intruder = await bff.signUp();
    const book = await bff.addBook(owner.user);
    const withCover: Book = await (await putCover(owner.headers, book.id, new Blob([await photo()]))).json();

    expect((await deleteCover(intruder.headers, book.id)).status).toBe(404);
    expect(storedImage(withCover.coverUrl)).toBeDefined();
  });
});

describe("deleting a book", () => {
  it("also deletes its cover image", async () => {
    const { user, headers } = await bff.signUp();
    const book = await bff.addBook(user);
    const withCover: Book = await (await putCover(headers, book.id, new Blob([await photo()]))).json();

    await deleteBookRoute(jsonRequest("DELETE", `/api/books/${book.id}`, { headers }), routeContext({ id: book.id }));

    expect(storedImage(withCover.coverUrl)).toBeUndefined();
  });
});
