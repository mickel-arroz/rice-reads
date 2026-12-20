import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { startTestBff, type TestBff } from "@test/bff";

import { POST as addBookRequest } from "../../../../books/route";
import { DELETE as removeBookRequest } from "../../../../books/[id]/route";
import { GET as listCollections, POST } from "../../../route";
import { DELETE, PUT } from "./route";

let bff: TestBff;
beforeAll(async () => {
  bff = await startTestBff();
});
afterAll(() => bff.close());

async function createCollection(headers: Headers, name: string): Promise<{ id: string }> {
  const response = await POST(
    new Request("http://localhost/api/collections", { method: "POST", headers, body: JSON.stringify({ name }) }),
  );
  return response.json();
}

async function addBook(headers: Headers, title: string): Promise<{ id: string }> {
  const response = await addBookRequest(
    new Request("http://localhost/api/books", { method: "POST", headers, body: JSON.stringify({ title, author: "A" }) }),
  );
  return response.json();
}

function request(method: "PUT" | "DELETE", headers: Headers, id: string, bookId: string) {
  const handler = method === "PUT" ? PUT : DELETE;
  return handler(new Request(`http://localhost/api/collections/${id}/books/${bookId}`, { method, headers }), {
    params: Promise.resolve({ id, bookId }),
  });
}

async function collectionsOf(headers: Headers) {
  const response = await listCollections(new Request("http://localhost/api/collections", { headers }));
  const { collections } = await response.json();
  return Object.fromEntries(
    collections.map((c: { name: string; bookCount: number; bookIds: string[] }) => [c.name, c]),
  ) as Record<string, { bookCount: number; bookIds: string[] }>;
}

describe("PUT /api/collections/:id/books/:bookId", () => {
  it("adds a book and returns the collection with its count", async () => {
    const { headers } = await bff.signUp();
    const collection = await createCollection(headers, "Verano");
    const book = await addBook(headers, "Rayuela");

    const response = await request("PUT", headers, collection.id, book.id);

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ id: collection.id, bookCount: 1, bookIds: [book.id] });
  });

  it("is idempotent: adding the same book twice keeps one", async () => {
    const { headers } = await bff.signUp();
    const collection = await createCollection(headers, "Verano");
    const book = await addBook(headers, "Rayuela");

    await request("PUT", headers, collection.id, book.id);
    const response = await request("PUT", headers, collection.id, book.id);

    expect(await response.json()).toMatchObject({ bookCount: 1 });
  });

  it("lets a book be in several collections, each counting its own books", async () => {
    const { headers } = await bff.signUp();
    const verano = await createCollection(headers, "Verano");
    const clasicos = await createCollection(headers, "Clásicos");
    const rayuela = await addBook(headers, "Rayuela");
    const ficciones = await addBook(headers, "Ficciones");

    await request("PUT", headers, verano.id, rayuela.id);
    await request("PUT", headers, clasicos.id, rayuela.id);
    await request("PUT", headers, clasicos.id, ficciones.id);

    const collections = await collectionsOf(headers);
    expect(collections["Verano"]).toMatchObject({ bookCount: 1, bookIds: [rayuela.id] });
    expect(collections["Clásicos"]).toMatchObject({ bookCount: 2, bookIds: [ficciones.id, rayuela.id] });
  });

  it("responds 404 for another user's collection or book", async () => {
    const alice = await bff.signUp();
    const bob = await bff.signUp();
    const alicesCollection = await createCollection(alice.headers, "De Alice");
    const alicesBook = await addBook(alice.headers, "De Alice");
    const bobsCollection = await createCollection(bob.headers, "De Bob");
    const bobsBook = await addBook(bob.headers, "De Bob");

    expect((await request("PUT", bob.headers, alicesCollection.id, bobsBook.id)).status).toBe(404);
    expect((await request("PUT", bob.headers, bobsCollection.id, alicesBook.id)).status).toBe(404);
    expect((await request("PUT", bob.headers, bobsCollection.id, "not-a-uuid")).status).toBe(404);
    expect((await collectionsOf(alice.headers))["De Alice"].bookCount).toBe(0);
    expect((await collectionsOf(bob.headers))["De Bob"].bookCount).toBe(0);
  });

  it("responds 401 without a session", async () => {
    expect((await request("PUT", new Headers(), crypto.randomUUID(), crypto.randomUUID())).status).toBe(401);
  });
});

describe("DELETE /api/collections/:id/books/:bookId", () => {
  it("takes the book out of that collection only, keeping the book", async () => {
    const { headers } = await bff.signUp();
    const verano = await createCollection(headers, "Verano");
    const clasicos = await createCollection(headers, "Clásicos");
    const book = await addBook(headers, "Rayuela");
    await request("PUT", headers, verano.id, book.id);
    await request("PUT", headers, clasicos.id, book.id);

    const response = await request("DELETE", headers, verano.id, book.id);

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ bookCount: 0, bookIds: [] });
    expect((await collectionsOf(headers))["Clásicos"].bookIds).toEqual([book.id]);
  });

  it("responds 404 for another user's collection or book", async () => {
    const alice = await bff.signUp();
    const bob = await bff.signUp();
    const collection = await createCollection(alice.headers, "De Alice");
    const book = await addBook(alice.headers, "De Alice");
    await request("PUT", alice.headers, collection.id, book.id);

    expect((await request("DELETE", bob.headers, collection.id, book.id)).status).toBe(404);
    expect((await collectionsOf(alice.headers))["De Alice"].bookCount).toBe(1);
  });
});

describe("deleting a book", () => {
  it("takes it out of its collections", async () => {
    const { headers } = await bff.signUp();
    const collection = await createCollection(headers, "Verano");
    const book = await addBook(headers, "Rayuela");
    await request("PUT", headers, collection.id, book.id);

    await removeBookRequest(new Request(`http://localhost/api/books/${book.id}`, { method: "DELETE", headers }), {
      params: Promise.resolve({ id: book.id }),
    });

    expect((await collectionsOf(headers))["Verano"]).toMatchObject({ bookCount: 0, bookIds: [] });
  });
});
