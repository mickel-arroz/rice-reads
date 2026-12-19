import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { startTestBff, type TestBff } from "@test/bff";

import { POST } from "../route";
import { DELETE, GET, PATCH } from "./route";

let bff: TestBff;
beforeAll(async () => {
  bff = await startTestBff();
});
afterAll(() => bff.close());

const url = (id: string) => `http://localhost/api/books/${id}`;
const context = (id: string) => ({ params: Promise.resolve({ id }) });

async function addBook(headers: Headers, body: object = { title: "Ficciones", author: "Jorge Luis Borges" }) {
  const response = await POST(
    new Request("http://localhost/api/books", { method: "POST", headers, body: JSON.stringify(body) }),
  );
  return response.json();
}

function getBook(headers: Headers, id: string) {
  return GET(new Request(url(id), { headers }), context(id));
}

function patchBook(headers: Headers, id: string, body: unknown) {
  return PATCH(
    new Request(url(id), { method: "PATCH", headers, body: JSON.stringify(body) }),
    context(id),
  );
}

function deleteBook(headers: Headers, id: string) {
  return DELETE(new Request(url(id), { method: "DELETE", headers }), context(id));
}

describe("GET /api/books/:id", () => {
  it("returns one of the user's books", async () => {
    const { headers } = await bff.signUp();
    const book = await addBook(headers, { title: "Ficciones", author: "Borges", categories: ["F"] });

    const response = await getBook(headers, book.id);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(book);
  });

  it("responds 404 for a book that doesn't exist or isn't a valid id", async () => {
    const { headers } = await bff.signUp();

    expect((await getBook(headers, crypto.randomUUID())).status).toBe(404);
    const response = await getBook(headers, "not-a-uuid");
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: { code: "NOT_FOUND", message: expect.any(String) },
    });
  });

  it("responds 401 without a session", async () => {
    expect((await getBook(new Headers(), crypto.randomUUID())).status).toBe(401);
  });
});

describe("PATCH /api/books/:id", () => {
  it("changes only the fields sent", async () => {
    const { headers } = await bff.signUp();
    const book = await addBook(headers, {
      title: "Ficcione",
      author: "Borges",
      description: "Cuentos.",
      categories: ["F"],
    });

    const response = await patchBook(headers, book.id, { title: "Ficciones", author: "Jorge Luis Borges" });

    expect(response.status).toBe(200);
    const updated = await response.json();
    expect(updated).toMatchObject({
      id: book.id,
      title: "Ficciones",
      author: "Jorge Luis Borges",
      description: "Cuentos.",
      categories: ["F"],
      createdAt: book.createdAt,
    });
    expect(await (await getBook(headers, book.id)).json()).toEqual(updated);
  });

  it("replaces the categories and clears the description", async () => {
    const { headers } = await bff.signUp();
    const book = await addBook(headers, { title: "T", author: "A", description: "D", categories: ["F", "D"] });

    const response = await patchBook(headers, book.id, { description: "", categories: ["X"] });

    expect(await response.json()).toMatchObject({ description: null, categories: ["X"] });
  });

  it.each([
    ["a blank title", { title: " " }],
    ["a blank author", { author: "" }],
    ["an unknown category code", { categories: ["Q", "nope"] }],
  ])("rejects %s with 400 and leaves the book as it was", async (_case, changes) => {
    const { headers } = await bff.signUp();
    const book = await addBook(headers);

    const response = await patchBook(headers, book.id, changes);

    expect(response.status).toBe(400);
    expect(await (await getBook(headers, book.id)).json()).toEqual(book);
  });

  it("responds 404 for a book that doesn't exist", async () => {
    const { headers } = await bff.signUp();

    expect((await patchBook(headers, crypto.randomUUID(), { title: "T" })).status).toBe(404);
  });
});

describe("DELETE /api/books/:id", () => {
  it("removes the book from the library", async () => {
    const { headers } = await bff.signUp();
    const book = await addBook(headers);

    const response = await deleteBook(headers, book.id);

    expect(response.status).toBe(204);
    expect((await getBook(headers, book.id)).status).toBe(404);
    expect((await deleteBook(headers, book.id)).status).toBe(404);
  });
});

describe("another user's book", () => {
  it("looks like it doesn't exist: 404 to read, edit or delete, and it stays untouched", async () => {
    const owner = await bff.signUp();
    const intruder = await bff.signUp();
    const book = await addBook(owner.headers);

    expect((await getBook(intruder.headers, book.id)).status).toBe(404);
    expect((await patchBook(intruder.headers, book.id, { title: "Mío" })).status).toBe(404);
    expect((await deleteBook(intruder.headers, book.id)).status).toBe(404);

    expect(await (await getBook(owner.headers, book.id)).json()).toEqual(book);
  });
});
