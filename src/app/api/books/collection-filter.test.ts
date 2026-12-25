import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { jsonRequest, routeContext, startTestBff, type TestBff } from "@test/bff";

import { GET } from "./route";

let bff: TestBff;
beforeAll(async () => {
  bff = await startTestBff();
});
afterAll(() => bff.close());

/** A collection of `user` with `books` in it, made through the backend. */
async function createCollection(user: { id: string }, name: string, books: { id: string }[] = []): Promise<string> {
  const created = await bff.collections.createCollection(user.id, { name });
  if (!created.ok) throw new Error(created.error);
  for (const book of books) await bff.collections.addBook(user.id, created.value.id, book.id);
  return created.value.id;
}

async function titlesFor(headers: Headers, query: string) {
  const response = await GET(jsonRequest("GET", `/api/books?${query}`, { headers }), routeContext());
  expect(response.status).toBe(200);
  const { books } = await response.json();
  return books.map((book: { title: string }) => book.title);
}

describe("GET /api/books by collection", () => {
  it("keeps the books in any of the asked collections", async () => {
    const { user, headers } = await bff.signUp();
    const rayuela = await bff.addBook(user, { title: "Rayuela", author: "Cortázar" });
    const ficciones = await bff.addBook(user, { title: "Ficciones", author: "Borges" });
    await bff.addBook(user, { title: "Sin colección", author: "Nadie" });
    const verano = await createCollection(user, "Verano", [rayuela]);
    const clasicos = await createCollection(user, "Clásicos", [rayuela, ficciones]);
    const vacia = await createCollection(user, "Vacía");

    expect(await titlesFor(headers, `collection=${verano}`)).toEqual(["Rayuela"]);
    expect(await titlesFor(headers, `collection=${verano}&collection=${clasicos}`)).toEqual(["Ficciones", "Rayuela"]);
    expect(await titlesFor(headers, `collection=${vacia}`)).toEqual([]);
  });

  it("combines with the other filters", async () => {
    const { user, headers } = await bff.signUp();
    const leido = await bff.addBook(user, { title: "Rayuela", author: "Cortázar", readingStatus: "read" });
    const pendiente = await bff.addBook(user, { title: "Bestiario", author: "Cortázar" });
    await bff.addBook(user, { title: "Rayuela fuera", author: "Cortázar", readingStatus: "read" });
    const verano = await createCollection(user, "Verano", [leido, pendiente]);

    expect(await titlesFor(headers, `collection=${verano}&status=read&q=rayuela`)).toEqual(["Rayuela"]);
  });

  it("finds none of the user's books in another user's collection", async () => {
    const alice = await bff.signUp();
    const bob = await bff.signUp();
    const alicesBook = await bff.addBook(alice.user, { title: "De Alice", author: "A" });
    const alicesCollection = await createCollection(alice.user, "De Alice", [alicesBook]);
    await bff.addBook(bob.user, { title: "De Bob", author: "B" });

    expect(await titlesFor(bob.headers, `collection=${alicesCollection}`)).toEqual([]);
  });

  it("rejects a collection id that isn't a UUID with 400", async () => {
    const { headers } = await bff.signUp();

    const response = await GET(jsonRequest("GET", "/api/books?collection=favoritos", { headers }), routeContext());

    expect(response.status).toBe(400);
  });
});
