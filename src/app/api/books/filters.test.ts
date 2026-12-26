import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { NewBookInput } from "@/shared/books";
import { jsonRequest, routeContext, startTestBff, type TestBff } from "@test/bff";

import { PATCH } from "./[id]/route";
import { GET } from "./route";

let bff: TestBff;
beforeAll(async () => {
  bff = await startTestBff();
});
afterAll(() => bff.close());

async function titlesFor(headers: Headers, query: string) {
  const response = await GET(jsonRequest("GET", `/api/books?${query}`, { headers }), routeContext());
  expect(response.status).toBe(200);
  const { books } = await response.json();
  return books.map((book: { title: string }) => book.title);
}

async function patchBook(headers: Headers, id: string, body: unknown) {
  const response = await PATCH(jsonRequest("PATCH", `/api/books/${id}`, { headers, json: body }), routeContext({ id }));
  expect(response.status).toBe(200);
}

describe("GET /api/books text search", () => {
  it("finds a book by its author ignoring case and accents", async () => {
    const { user, headers } = await bff.signUp();
    await bff.addBook(user, { title: "Cien años de soledad", author: "Gabriel García Márquez" });
    await bff.addBook(user, { title: "Rayuela", author: "Julio Cortázar" });

    expect(await titlesFor(headers, "q=garcia+marquez")).toEqual(["Cien años de soledad"]);
  });

  it("needs every word, in any order, in the title or the author", async () => {
    const { user, headers } = await bff.signUp();
    await bff.addBook(user, { title: "El Otoño del Patriarca", author: "Gabriel García Márquez" });
    await bff.addBook(user, { title: "El amor en los tiempos del cólera", author: "Gabriel García Márquez" });

    expect(await titlesFor(headers, "q=OTONO+gabriel")).toEqual(["El Otoño del Patriarca"]);
  });

  it("treats % and _ as plain characters", async () => {
    const { user, headers } = await bff.signUp();
    await bff.addBook(user, { title: "100% Cuentos", author: "Varios" });
    await bff.addBook(user, { title: "Cuentos", author: "Varios" });

    expect(await titlesFor(headers, "q=%25")).toEqual(["100% Cuentos"]);
    expect(await titlesFor(headers, "q=_")).toEqual([]);
  });
});

describe("GET /api/books filters", () => {
  it("filters by reading status, keeping books with any of the asked statuses", async () => {
    const { user, headers } = await bff.signUp();
    await bff.addBook(user, { title: "Leído", author: "A", readingStatus: "read" });
    await bff.addBook(user, { title: "Leyendo", author: "A", readingStatus: "reading" });
    await bff.addBook(user, { title: "Pendiente", author: "A" });
    await bff.addBook(user, { title: "Deseado", author: "A", ownership: "wanted" });

    expect(await titlesFor(headers, "status=read")).toEqual(["Leído"]);
    expect(await titlesFor(headers, "status=read&status=reading")).toEqual(["Leyendo", "Leído"]);
  });

  it("filters by ownership", async () => {
    const { user, headers } = await bff.signUp();
    await bff.addBook(user, { title: "Deseado", author: "A", ownership: "wanted" });
    await bff.addBook(user, { title: "Prestado", author: "A", ownership: "lent", loan: { to: "Ana" } });
    await bff.addBook(user, { title: "Mío", author: "A" });

    expect(await titlesFor(headers, "ownership=wanted")).toEqual(["Deseado"]);
    expect(await titlesFor(headers, "ownership=wanted&ownership=lent")).toEqual(["Prestado", "Deseado"]);
  });

  it("filters by an author ignoring case and accents", async () => {
    const { user, headers } = await bff.signUp();
    await bff.addBook(user, { title: "Rayuela", author: "Julio Cortázar" });
    await bff.addBook(user, { title: "Bestiario", author: "julio cortazar" });
    await bff.addBook(user, { title: "Ficciones", author: "Jorge Luis Borges" });

    expect(await titlesFor(headers, "author=JULIO+CORTAZAR")).toEqual(["Bestiario", "Rayuela"]);
  });

  it("filters by an author as written", async () => {
    const { user, headers } = await bff.signUp();
    await bff.addBook(user, { title: "Rayuela", author: "Julio Cortázar" });
    await bff.addBook(user, { title: "Ficciones", author: "Jorge Luis Borges" });
    await bff.addBook(user, { title: "Final del juego", author: "Julio Cortázar" });

    expect(await titlesFor(headers, `author=${encodeURIComponent("Julio Cortázar")}`)).toEqual([
      "Final del juego",
      "Rayuela",
    ]);
  });

  it("keeps the books by any of several authors", async () => {
    const { user, headers } = await bff.signUp();
    await bff.addBook(user, { title: "Rayuela", author: "Julio Cortázar" });
    await bff.addBook(user, { title: "Ficciones", author: "Jorge Luis Borges" });
    await bff.addBook(user, { title: "Pedro Páramo", author: "Juan Rulfo" });

    expect(await titlesFor(headers, "author=julio+cortazar&author=Juan+Rulfo")).toEqual(["Pedro Páramo", "Rayuela"]);
  });

  it("combines the text search and every filter", async () => {
    const { user, headers } = await bff.signUp();
    const book = { author: "Julio Cortázar", readingStatus: "read" } satisfies Partial<NewBookInput>;
    await bff.addBook(user, { ...book, title: "Rayuela" });
    await bff.addBook(user, { ...book, title: "Rayuela (pendiente)", readingStatus: "pending" });
    await bff.addBook(user, { ...book, title: "Rayuela (de otro)", author: "Otro" });
    await bff.addBook(user, { ...book, title: "Rayuela (vendido)", ownership: "sold" });
    await bff.addBook(user, { ...book, title: "Bestiario" });

    const query = `q=rayuela&status=read&ownership=owned&author=${encodeURIComponent("Julio Cortázar")}`;
    expect(await titlesFor(headers, query)).toEqual(["Rayuela"]);
  });

  it("never returns another user's books", async () => {
    const ada = await bff.signUp();
    const grace = await bff.signUp();
    await bff.addBook(ada.user, { title: "Rayuela", author: "Julio Cortázar" });
    await bff.addBook(grace.user, { title: "Rayuela de Grace", author: "Julio Cortázar" });

    const query = `q=rayuela&status=pending&author=${encodeURIComponent("Julio Cortázar")}`;
    expect(await titlesFor(ada.headers, query)).toEqual(["Rayuela"]);
  });

  it("returns no books when nothing matches", async () => {
    const { user, headers } = await bff.signUp();
    await bff.addBook(user, { title: "Rayuela", author: "Julio Cortázar" });

    expect(await titlesFor(headers, "q=quijote")).toEqual([]);
  });

  it.each([
    ["an unknown reading status", "status=finished"],
    ["an unknown ownership", "ownership=borrowed"],
    ["an unknown order", "sort=pages"],
    ["a search over 200 characters", `q=${"x".repeat(201)}`],
  ])("rejects %s with 400", async (_case, query) => {
    const { headers } = await bff.signUp();

    const response = await GET(jsonRequest("GET", `/api/books?${query}`, { headers }), routeContext());

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: { code: "INVALID_INPUT", message: expect.any(String) } });
  });
});

describe("GET /api/books order", () => {
  async function libraryOfThree() {
    const { user, headers } = await bff.signUp();
    await bff.addBook(user, { title: "Ébano", author: "Ryszard Kapuściński" });
    await bff.addBook(user, { title: "ficciones", author: "Jorge Luis Borges" });
    await bff.addBook(user, { title: "Abril rojo", author: "Santiago Roncagliolo" });
    await bff.addBook(user, { title: "El Aleph", author: "Jorge Luis Borges" });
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

describe("GET /api/books reversed orders and by rating", () => {
  it("reverses each order, keeping an author's titles from A to Z", async () => {
    const { user, headers } = await bff.signUp();
    await bff.addBook(user, { title: "Ficciones", author: "Jorge Luis Borges" });
    await bff.addBook(user, { title: "Ébano", author: "Ryszard Kapuściński" });
    await bff.addBook(user, { title: "El Aleph", author: "Jorge Luis Borges" });

    expect(await titlesFor(headers, "sort=oldest")).toEqual(["Ficciones", "Ébano", "El Aleph"]);
    expect(await titlesFor(headers, "sort=title-desc")).toEqual(["Ficciones", "El Aleph", "Ébano"]);
    expect(await titlesFor(headers, "sort=author-desc")).toEqual(["Ébano", "El Aleph", "Ficciones"]);
  });

  it("orders by stars both ways, with the books that show no rating always last", async () => {
    const { user, headers } = await bff.signUp();
    const rated = async (title: string, stars: number) => {
      const { id } = await bff.addBook(user, { title, readingStatus: "read" });
      await patchBook(headers, id, { rating: { stars } });
      return id;
    };
    await rated("Tres y medio", 3.5);
    await bff.addBook(user, { title: "Sin valorar" });
    await rated("Cinco", 5);
    await rated("Media", 0.5);
    // Its stars are kept but not shown while it is being read again.
    await patchBook(headers, await rated("Releyendo", 4), { readingStatus: "reading" });

    const unrated = ["Releyendo", "Sin valorar"];
    expect(await titlesFor(headers, "sort=rating")).toEqual(["Cinco", "Tres y medio", "Media", ...unrated]);
    expect(await titlesFor(headers, "sort=rating-asc")).toEqual(["Media", "Tres y medio", "Cinco", ...unrated]);
    const first = await (await GET(jsonRequest("GET", "/api/books?sort=rating&limit=3", { headers }), routeContext())).json();
    expect(await titlesFor(headers, `sort=rating&limit=3&cursor=${first.nextCursor}`)).toEqual(unrated);
  });
});

describe("GET /api/books loans (ownership=lent&sort=lent)", () => {
  it("lists only the user's lent books, the longest out first, with to whom and since when", async () => {
    const { user, headers } = await bff.signUp();
    await bff.addBook(user, { title: "Terramar" });
    await bff.addBook(user, { title: "Los desposeídos", ownership: "sold" });
    const recent = await bff.addBook(user, {
      title: "La mano izquierda de la oscuridad",
      ownership: "lent",
      loan: { to: "Marta", since: "2026-02-20" },
    });
    const oldest = await bff.addBook(user, {
      title: "El nombre del mundo es bosque",
      ownership: "lent",
      loan: { to: "Pablo", since: "2025-11-03" },
    });
    const other = await bff.signUp();
    await bff.addBook(other.user, { title: "Lavinia", ownership: "lent", loan: { to: "Eva" } });

    const response = await GET(jsonRequest("GET", "/api/books?ownership=lent&sort=lent", { headers }), routeContext());

    expect(response.status).toBe(200);
    const { books } = await response.json();
    expect(books).toEqual([oldest, recent]);
    expect(books.map((book: { loan: unknown }) => book.loan)).toEqual([
      { to: "Pablo", since: "2025-11-03" },
      { to: "Marta", since: "2026-02-20" },
    ]);
  });
});
