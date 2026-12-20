import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { startTestBff, type TestBff } from "@test/bff";

import { GET, POST } from "./route";

let bff: TestBff;
beforeAll(async () => {
  bff = await startTestBff();
});
afterAll(() => bff.close());

async function addBook(headers: Headers, book: Record<string, unknown>) {
  const response = await POST(
    new Request("http://localhost/api/books", { method: "POST", headers, body: JSON.stringify(book) }),
  );
  if (response.status !== 201) throw new Error(`addBook failed: ${response.status}`);
}

async function titlesFor(headers: Headers, query: string) {
  const response = await GET(new Request(`http://localhost/api/books?${query}`, { headers }));
  expect(response.status).toBe(200);
  const { books } = await response.json();
  return books.map((book: { title: string }) => book.title);
}

describe("GET /api/books text search", () => {
  it("finds a book by its author ignoring case and accents", async () => {
    const { headers } = await bff.signUp();
    await addBook(headers, { title: "Cien años de soledad", author: "Gabriel García Márquez" });
    await addBook(headers, { title: "Rayuela", author: "Julio Cortázar" });

    expect(await titlesFor(headers, "q=garcia+marquez")).toEqual(["Cien años de soledad"]);
  });

  it("needs every word, in any order, in the title or the author", async () => {
    const { headers } = await bff.signUp();
    await addBook(headers, { title: "El Otoño del Patriarca", author: "Gabriel García Márquez" });
    await addBook(headers, { title: "El amor en los tiempos del cólera", author: "Gabriel García Márquez" });

    expect(await titlesFor(headers, "q=OTONO+gabriel")).toEqual(["El Otoño del Patriarca"]);
  });

  it("treats % and _ as plain characters", async () => {
    const { headers } = await bff.signUp();
    await addBook(headers, { title: "100% Cuentos", author: "Varios" });
    await addBook(headers, { title: "Cuentos", author: "Varios" });

    expect(await titlesFor(headers, "q=%25")).toEqual(["100% Cuentos"]);
    expect(await titlesFor(headers, "q=_")).toEqual([]);
  });
});

describe("GET /api/books filters", () => {
  it("filters by reading status, keeping books with any of the asked statuses", async () => {
    const { headers } = await bff.signUp();
    await addBook(headers, { title: "Leído", author: "A", readingStatus: "read" });
    await addBook(headers, { title: "Leyendo", author: "A", readingStatus: "reading" });
    await addBook(headers, { title: "Pendiente", author: "A" });
    await addBook(headers, { title: "Deseado", author: "A", ownership: "wanted" });

    expect(await titlesFor(headers, "status=read")).toEqual(["Leído"]);
    expect(await titlesFor(headers, "status=read&status=reading")).toEqual(["Leyendo", "Leído"]);
  });

  it("filters by ownership", async () => {
    const { headers } = await bff.signUp();
    await addBook(headers, { title: "Deseado", author: "A", ownership: "wanted" });
    await addBook(headers, { title: "Prestado", author: "A", ownership: "lent", loan: { to: "Ana" } });
    await addBook(headers, { title: "Mío", author: "A" });

    expect(await titlesFor(headers, "ownership=wanted")).toEqual(["Deseado"]);
    expect(await titlesFor(headers, "ownership=wanted&ownership=lent")).toEqual(["Prestado", "Deseado"]);
  });

  it("filters by one or more categories, keeping books in any of them", async () => {
    const { headers } = await bff.signUp();
    await addBook(headers, { title: "Novela", author: "A", categories: ["F"] });
    await addBook(headers, { title: "Teatro", author: "A", categories: ["D"] });
    await addBook(headers, { title: "Novela y teatro", author: "A", categories: ["D", "F"] });
    await addBook(headers, { title: "Sin categoría", author: "A" });

    expect(await titlesFor(headers, "category=F")).toEqual(["Novela y teatro", "Novela"]);
    expect(await titlesFor(headers, "category=F&category=D")).toEqual(["Novela y teatro", "Teatro", "Novela"]);
  });

  it("filters by an author exactly as written", async () => {
    const { headers } = await bff.signUp();
    await addBook(headers, { title: "Rayuela", author: "Julio Cortázar" });
    await addBook(headers, { title: "Ficciones", author: "Jorge Luis Borges" });
    await addBook(headers, { title: "Final del juego", author: "Julio Cortázar" });

    expect(await titlesFor(headers, `author=${encodeURIComponent("Julio Cortázar")}`)).toEqual([
      "Final del juego",
      "Rayuela",
    ]);
  });

  it("combines the text search and every filter", async () => {
    const { headers } = await bff.signUp();
    const book = { author: "Julio Cortázar", readingStatus: "read", categories: ["F"] };
    await addBook(headers, { ...book, title: "Rayuela" });
    await addBook(headers, { ...book, title: "Rayuela (pendiente)", readingStatus: "pending" });
    await addBook(headers, { ...book, title: "Rayuela (teatro)", categories: ["D"] });
    await addBook(headers, { ...book, title: "Rayuela (de otro)", author: "Otro" });
    await addBook(headers, { ...book, title: "Rayuela (vendido)", ownership: "sold" });
    await addBook(headers, { ...book, title: "Bestiario" });

    const query = `q=rayuela&status=read&ownership=owned&category=F&author=${encodeURIComponent("Julio Cortázar")}`;
    expect(await titlesFor(headers, query)).toEqual(["Rayuela"]);
  });

  it("never returns another user's books", async () => {
    const ada = await bff.signUp();
    const grace = await bff.signUp();
    await addBook(ada.headers, { title: "Rayuela", author: "Julio Cortázar", categories: ["F"] });
    await addBook(grace.headers, { title: "Rayuela de Grace", author: "Julio Cortázar", categories: ["F"] });

    const query = `q=rayuela&status=pending&category=F&author=${encodeURIComponent("Julio Cortázar")}`;
    expect(await titlesFor(ada.headers, query)).toEqual(["Rayuela"]);
  });

  it("returns no books when nothing matches", async () => {
    const { headers } = await bff.signUp();
    await addBook(headers, { title: "Rayuela", author: "Julio Cortázar" });

    expect(await titlesFor(headers, "q=quijote")).toEqual([]);
  });

  it.each([
    ["an unknown reading status", "status=finished"],
    ["an unknown ownership", "ownership=borrowed"],
    ["an unknown category", "category=ZZ"],
    ["an unknown order", "sort=rating"],
    ["a search over 200 characters", `q=${"x".repeat(201)}`],
  ])("rejects %s with 400", async (_case, query) => {
    const { headers } = await bff.signUp();

    const response = await GET(new Request(`http://localhost/api/books?${query}`, { headers }));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: { code: "INVALID_INPUT", message: expect.any(String) } });
  });
});

describe("GET /api/books order", () => {
  async function libraryOfThree() {
    const { headers } = await bff.signUp();
    await addBook(headers, { title: "Ébano", author: "Ryszard Kapuściński" });
    await addBook(headers, { title: "ficciones", author: "Jorge Luis Borges" });
    await addBook(headers, { title: "Abril rojo", author: "Santiago Roncagliolo" });
    await addBook(headers, { title: "El Aleph", author: "Jorge Luis Borges" });
    return headers;
  }

  it("lists the newest first by default", async () => {
    const headers = await libraryOfThree();

    expect(await titlesFor(headers, "")).toEqual(["El Aleph", "Abril rojo", "ficciones", "Ébano"]);
    expect(await titlesFor(headers, "sort=newest")).toEqual(["El Aleph", "Abril rojo", "ficciones", "Ébano"]);
  });

  it("sorts by title alphabetically, ignoring case and accents", async () => {
    const headers = await libraryOfThree();

    expect(await titlesFor(headers, "sort=title")).toEqual(["Abril rojo", "Ébano", "El Aleph", "ficciones"]);
  });

  it("sorts by author, then by title", async () => {
    const headers = await libraryOfThree();

    expect(await titlesFor(headers, "sort=author")).toEqual(["El Aleph", "ficciones", "Ébano", "Abril rojo"]);
  });
});
