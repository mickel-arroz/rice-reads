import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { startTestBff, type TestBff } from "@test/bff";

import { PUT as putBook } from "../collections/[id]/books/[bookId]/route";
import { POST as postCollection } from "../collections/route";
import { GET, POST } from "./route";

let bff: TestBff;
beforeAll(async () => {
  bff = await startTestBff();
});
afterAll(() => bff.close());

async function addBook(headers: Headers, book: Record<string, unknown>): Promise<string> {
  const response = await POST(
    new Request("http://localhost/api/books", { method: "POST", headers, body: JSON.stringify(book) }),
  );
  return (await response.json()).id;
}

async function createCollection(headers: Headers, name: string, bookIds: string[] = []): Promise<string> {
  const response = await postCollection(
    new Request("http://localhost/api/collections", { method: "POST", headers, body: JSON.stringify({ name }) }),
  );
  const { id } = await response.json();
  for (const bookId of bookIds) {
    await putBook(new Request(`http://localhost/api/collections/${id}/books/${bookId}`, { method: "PUT", headers }), {
      params: Promise.resolve({ id, bookId }),
    });
  }
  return id;
}

async function titlesFor(headers: Headers, query: string) {
  const response = await GET(new Request(`http://localhost/api/books?${query}`, { headers }));
  expect(response.status).toBe(200);
  const { books } = await response.json();
  return books.map((book: { title: string }) => book.title);
}

describe("GET /api/books by collection", () => {
  it("keeps the books in any of the asked collections", async () => {
    const { headers } = await bff.signUp();
    const rayuela = await addBook(headers, { title: "Rayuela", author: "Cortázar" });
    const ficciones = await addBook(headers, { title: "Ficciones", author: "Borges" });
    await addBook(headers, { title: "Sin colección", author: "Nadie" });
    const verano = await createCollection(headers, "Verano", [rayuela]);
    const clasicos = await createCollection(headers, "Clásicos", [rayuela, ficciones]);
    const vacia = await createCollection(headers, "Vacía");

    expect(await titlesFor(headers, `collection=${verano}`)).toEqual(["Rayuela"]);
    expect(await titlesFor(headers, `collection=${verano}&collection=${clasicos}`)).toEqual(["Ficciones", "Rayuela"]);
    expect(await titlesFor(headers, `collection=${vacia}`)).toEqual([]);
  });

  it("combines with the other filters", async () => {
    const { headers } = await bff.signUp();
    const leido = await addBook(headers, { title: "Rayuela", author: "Cortázar", readingStatus: "read" });
    const pendiente = await addBook(headers, { title: "Bestiario", author: "Cortázar" });
    await addBook(headers, { title: "Rayuela fuera", author: "Cortázar", readingStatus: "read" });
    const verano = await createCollection(headers, "Verano", [leido, pendiente]);

    expect(await titlesFor(headers, `collection=${verano}&status=read&q=rayuela`)).toEqual(["Rayuela"]);
  });

  it("finds none of the user's books in another user's collection", async () => {
    const alice = await bff.signUp();
    const bob = await bff.signUp();
    const alicesBook = await addBook(alice.headers, { title: "De Alice", author: "A" });
    const alicesCollection = await createCollection(alice.headers, "De Alice", [alicesBook]);
    await addBook(bob.headers, { title: "De Bob", author: "B" });

    expect(await titlesFor(bob.headers, `collection=${alicesCollection}`)).toEqual([]);
  });

  it("rejects a collection id that isn't a UUID with 400", async () => {
    const { headers } = await bff.signUp();

    const response = await GET(new Request("http://localhost/api/books?collection=favoritos", { headers }));

    expect(response.status).toBe(400);
  });
});
