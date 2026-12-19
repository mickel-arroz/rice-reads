import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { MemoryCoverStorage } from "@/server/covers/cover-storage";
import type { Book } from "@/shared/books";
import { coverLimits } from "@/shared/covers";
import { startTestBff, type TestBff } from "@test/bff";

import { POST } from "../../route";
import { DELETE as deleteBookRoute, GET as getBookRoute } from "../route";
import { DELETE, PUT } from "./route";

let bff: TestBff;
let storage: MemoryCoverStorage;
beforeAll(async () => {
  bff = await startTestBff();
  storage = bff.coverStorage as MemoryCoverStorage;
});
afterAll(() => bff.close());

const context = (id: string) => ({ params: Promise.resolve({ id }) });
const coverUrl = (id: string) => `http://localhost/api/books/${id}/cover`;

async function addBook(headers: Headers): Promise<Book> {
  const response = await POST(
    new Request("http://localhost/api/books", {
      method: "POST",
      headers,
      body: JSON.stringify({ title: "Rayuela", author: "Julio Cortázar" }),
    }),
  );
  return response.json();
}

async function getBook(headers: Headers, id: string): Promise<Book> {
  return (await getBookRoute(new Request(`http://localhost/api/books/${id}`, { headers }), context(id))).json();
}

function photo(width = 1200, height = 1800) {
  return sharp({ create: { width, height, channels: 3, background: "#14b8a6" } }).jpeg().toBuffer();
}

function putCover(headers: Headers, id: string, file: Blob | string | null, filename = "cover.jpg") {
  const form = new FormData();
  if (file instanceof Blob) form.set("cover", file, filename);
  else if (file !== null) form.set("cover", file);
  return PUT(new Request(coverUrl(id), { method: "PUT", headers, body: form }), context(id));
}

function deleteCover(headers: Headers, id: string) {
  return DELETE(new Request(coverUrl(id), { method: "DELETE", headers }), context(id));
}

/** The stored image behind a cover URL of the in-memory storage. */
function storedImage(url: string | null) {
  return url ? storage.read(url.replace("/api/covers/", "")) : undefined;
}

describe("PUT /api/books/:id/cover", () => {
  it("stores the image as a normalized WebP and returns the book with its cover URL", async () => {
    const { headers } = await bff.signUp();
    const book = await addBook(headers);

    const response = await putCover(headers, book.id, new Blob([await photo()], { type: "image/jpeg" }));

    expect(response.status).toBe(200);
    const updated: Book = await response.json();
    expect(updated.coverUrl).toMatch(/^\/api\/covers\/.+\.webp$/);
    expect(await getBook(headers, book.id)).toEqual(updated);
    const stored = storedImage(updated.coverUrl);
    expect(stored && (await sharp(stored).metadata())).toMatchObject({ format: "webp", width: 800 });
  });

  it("judges the file by its content, not its name or type", async () => {
    const { headers } = await bff.signUp();
    const book = await addBook(headers);

    const disguised = new Blob(["just some text"], { type: "image/jpeg" });
    const response = await putCover(headers, book.id, disguised, "photo.jpg");

    expect(response.status).toBe(415);
    expect(await response.json()).toEqual({ error: { code: "UNSUPPORTED_IMAGE", message: expect.any(String) } });
    expect((await getBook(headers, book.id)).coverUrl).toBeNull();
  });

  it("refuses a file over 4 MB with 413", async () => {
    const { headers } = await bff.signUp();
    const book = await addBook(headers);

    const response = await putCover(headers, book.id, new Blob([new Uint8Array(coverLimits.maxBytes + 1)]));

    expect(response.status).toBe(413);
    expect((await response.json()).error.code).toBe("FILE_TOO_LARGE");
  });

  it.each([
    ["no file", null],
    ["a text field instead of a file", "cover.jpg"],
  ])("answers 400 for %s", async (_case, file) => {
    const { headers } = await bff.signUp();
    const book = await addBook(headers);

    expect((await putCover(headers, book.id, file)).status).toBe(400);
  });

  it("answers 400 for a body that isn't multipart", async () => {
    const { headers } = await bff.signUp();
    const book = await addBook(headers);

    const response = await PUT(
      new Request(coverUrl(book.id), { method: "PUT", headers, body: JSON.stringify({ cover: "x" }) }),
      context(book.id),
    );

    expect(response.status).toBe(400);
  });

  it("deletes the previous image when the cover is replaced", async () => {
    const { headers } = await bff.signUp();
    const book = await addBook(headers);
    const first: Book = await (await putCover(headers, book.id, new Blob([await photo()]))).json();

    const second: Book = await (await putCover(headers, book.id, new Blob([await photo(400, 600)]))).json();

    expect(second.coverUrl).not.toBe(first.coverUrl);
    expect(storedImage(second.coverUrl)).toBeDefined();
    expect(storedImage(first.coverUrl)).toBeUndefined();
  });

  it("answers 404 for another user's book and leaves it untouched", async () => {
    const owner = await bff.signUp();
    const intruder = await bff.signUp();
    const book = await addBook(owner.headers);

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
    const { headers } = await bff.signUp();
    const book = await addBook(headers);
    const withCover: Book = await (await putCover(headers, book.id, new Blob([await photo()]))).json();

    const response = await deleteCover(headers, book.id);

    expect(response.status).toBe(200);
    expect((await response.json()).coverUrl).toBeNull();
    expect((await getBook(headers, book.id)).coverUrl).toBeNull();
    expect(storedImage(withCover.coverUrl)).toBeUndefined();
  });

  it("is a no-op for a book without a cover", async () => {
    const { headers } = await bff.signUp();
    const book = await addBook(headers);

    const response = await deleteCover(headers, book.id);

    expect(response.status).toBe(200);
    expect((await response.json()).coverUrl).toBeNull();
  });

  it("answers 404 for another user's book and keeps its cover", async () => {
    const owner = await bff.signUp();
    const intruder = await bff.signUp();
    const book = await addBook(owner.headers);
    const withCover: Book = await (await putCover(owner.headers, book.id, new Blob([await photo()]))).json();

    expect((await deleteCover(intruder.headers, book.id)).status).toBe(404);
    expect(storedImage(withCover.coverUrl)).toBeDefined();
  });
});

describe("deleting a book", () => {
  it("also deletes its cover image", async () => {
    const { headers } = await bff.signUp();
    const book = await addBook(headers);
    const withCover: Book = await (await putCover(headers, book.id, new Blob([await photo()]))).json();

    await deleteBookRoute(new Request(`http://localhost/api/books/${book.id}`, { method: "DELETE", headers }), context(book.id));

    expect(storedImage(withCover.coverUrl)).toBeUndefined();
  });
});
