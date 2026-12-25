import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { jsonRequest, routeContext, startTestBff, type TestBff } from "@test/bff";

import { DELETE, GET, PATCH } from "./route";

let bff: TestBff;
beforeAll(async () => {
  bff = await startTestBff();
});
afterAll(() => bff.close());

const path = (id: string) => `/api/books/${id}`;

const getBook = (headers: Headers, id: string) => GET(jsonRequest("GET", path(id), { headers }), routeContext({ id }));

const patchBook = (headers: Headers, id: string, json: unknown) =>
  PATCH(jsonRequest("PATCH", path(id), { headers, json }), routeContext({ id }));

const deleteBook = (headers: Headers, id: string) =>
  DELETE(jsonRequest("DELETE", path(id), { headers }), routeContext({ id }));

describe("GET /api/books/:id", () => {
  it("returns one of the user's books", async () => {
    const { user, headers } = await bff.signUp();
    const book = await bff.addBook(user, { title: "Ficciones", author: "Borges", categories: ["F"] });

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
    const { user, headers } = await bff.signUp();
    const book = await bff.addBook(user, {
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
    const { user, headers } = await bff.signUp();
    const book = await bff.addBook(user, { title: "T", author: "A", description: "D", categories: ["F", "D"] });

    const response = await patchBook(headers, book.id, { description: "", categories: ["X"] });

    expect(await response.json()).toMatchObject({ description: null, categories: ["X"] });
  });

  it.each([
    ["a blank title", { title: " " }],
    ["a blank author", { author: "" }],
    ["an unknown category code", { categories: ["Q", "nope"] }],
  ])("rejects %s with 400 and leaves the book as it was", async (_case, changes) => {
    const { user, headers } = await bff.signUp();
    const book = await bff.addBook(user);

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
    const { user, headers } = await bff.signUp();
    const book = await bff.addBook(user);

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
    const book = await bff.addBook(owner.user);

    expect((await getBook(intruder.headers, book.id)).status).toBe(404);
    expect((await patchBook(intruder.headers, book.id, { title: "Mío" })).status).toBe(404);
    expect((await deleteBook(intruder.headers, book.id)).status).toBe(404);

    expect(await (await getBook(owner.headers, book.id)).json()).toEqual(book);
  });
});
