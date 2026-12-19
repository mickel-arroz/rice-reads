import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { startTestBff, type TestBff } from "@test/bff";

import { GET, POST } from "./route";

let bff: TestBff;
beforeAll(async () => {
  bff = await startTestBff();
});
afterAll(() => bff.close());

function postBook(headers: Headers, body: unknown) {
  return POST(
    new Request("http://localhost/api/books", {
      method: "POST",
      headers,
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

function listBooks(headers: Headers) {
  return GET(new Request("http://localhost/api/books", { headers }));
}

describe("POST /api/books", () => {
  it("adds a book to the user's library", async () => {
    const { headers } = await bff.signUp();

    const response = await postBook(headers, {
      title: "  Cien años de soledad ",
      author: "Gabriel García Márquez",
      description: "Macondo y los Buendía.",
      categories: ["F", "D"],
    });

    expect(response.status).toBe(201);
    const book = await response.json();
    expect(book).toEqual({
      id: expect.any(String),
      title: "Cien años de soledad",
      author: "Gabriel García Márquez",
      description: "Macondo y los Buendía.",
      categories: ["D", "F"],
      readingStatus: "pending",
      ownership: "owned",
      loan: null,
      coverUrl: null,
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    });
  });

  it("only needs a title and an author", async () => {
    const { headers } = await bff.signUp();

    const response = await postBook(headers, { title: "Rayuela", author: "Julio Cortázar" });

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ description: null, categories: [] });
  });

  it.each([
    ["a missing title", { author: "Anónimo" }],
    ["a blank title", { title: "   ", author: "Anónimo" }],
    ["a missing author", { title: "El Lazarillo" }],
    ["a title over 200 characters", { title: "x".repeat(201), author: "Anónimo" }],
    ["an author over 150 characters", { title: "El Lazarillo", author: "x".repeat(151) }],
    ["a description over 2000 characters", { title: "T", author: "A", description: "x".repeat(2001) }],
    ["an unknown category code", { title: "T", author: "A", categories: ["F", "ZZ"] }],
    ["categories that are not a list", { title: "T", author: "A", categories: "F" }],
  ])("rejects %s with 400", async (_case, body) => {
    const { headers } = await bff.signUp();

    const response = await postBook(headers, body);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: { code: "INVALID_INPUT", message: expect.any(String) },
    });
  });

  it("rejects a body that is not JSON with 400", async () => {
    const { headers } = await bff.signUp();

    const response = await postBook(headers, "{not json");

    expect(response.status).toBe(400);
  });

  it("responds 401 without a session", async () => {
    const response = await postBook(new Headers(), { title: "T", author: "A" });

    expect(response.status).toBe(401);
  });
});

describe("GET /api/books", () => {
  it("lists only the session user's books, newest first", async () => {
    const ada = await bff.signUp();
    const grace = await bff.signUp();
    await postBook(ada.headers, { title: "Primero", author: "A" });
    await postBook(ada.headers, { title: "Segundo", author: "A" });
    await postBook(grace.headers, { title: "De Grace", author: "G" });

    const response = await listBooks(ada.headers);

    expect(response.status).toBe(200);
    const { books } = await response.json();
    expect(books.map((book: { title: string }) => book.title)).toEqual(["Segundo", "Primero"]);
  });

  it("returns an empty list for a new library", async () => {
    const { headers } = await bff.signUp();

    const response = await listBooks(headers);

    expect(await response.json()).toEqual({ books: [] });
  });

  it("responds 401 without a session", async () => {
    const response = await listBooks(new Headers());

    expect(response.status).toBe(401);
  });
});
