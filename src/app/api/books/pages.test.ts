import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { BookPage } from "@/shared/books";
import { jsonRequest, routeContext, startTestBff, type TestBff, type TestSession } from "@test/bff";

import { GET } from "./route";

let bff: TestBff;
beforeAll(async () => {
  bff = await startTestBff();
});
afterAll(() => bff.close());

async function getPage(headers: Headers, query: string): Promise<BookPage> {
  const response = await GET(jsonRequest("GET", `/api/books?${query}`, { headers }), routeContext());
  expect(response.status).toBe(200);
  return response.json();
}

const titlesOf = (page: BookPage) => page.books.map((book) => book.title);

/** Every batch of the list, following its cursors; `between` runs after each one. */
async function allPages(headers: Headers, query: string, between?: (page: BookPage, index: number) => Promise<unknown>) {
  const pages: BookPage[] = [];
  let cursor: string | null = null;
  do {
    const page: BookPage = await getPage(headers, cursor ? `${query}&cursor=${cursor}` : query);
    pages.push(page);
    await between?.(page, pages.length - 1);
    cursor = page.nextCursor;
  } while (cursor);
  return pages;
}

async function readerWith(...titles: string[]): Promise<TestSession> {
  const session = await bff.signUp();
  for (const title of titles) await bff.addBook(session.user, { title });
  return session;
}

describe("GET /api/books in batches", () => {
  it("gives the newest books first and the rest with the cursor, without repeating any", async () => {
    const { headers } = await readerWith("Uno", "Dos", "Tres", "Cuatro", "Cinco");

    const pages = await allPages(headers, "limit=2");

    expect(pages.map(titlesOf)).toEqual([["Cinco", "Cuatro"], ["Tres", "Dos"], ["Uno"]]);
    expect(pages.map((page) => page.total)).toEqual([5, 5, 5]);
  });

  it("has no next batch when the last one is exactly full", async () => {
    const { headers } = await readerWith("Uno", "Dos");

    const page = await getPage(headers, "limit=2");

    expect(titlesOf(page)).toEqual(["Dos", "Uno"]);
    expect(page.nextCursor).toBeNull();
  });

  it("gives every book without a limit", async () => {
    const { headers } = await readerWith("Uno", "Dos", "Tres");

    expect(await getPage(headers, "")).toMatchObject({ total: 3, libraryTotal: 3, nextCursor: null });
    expect(titlesOf(await getPage(headers, ""))).toEqual(["Tres", "Dos", "Uno"]);
  });

  it("orders the whole library, not each batch", async () => {
    const { headers } = await readerWith("Zama", "Ébano", "abril rojo", "Tomo 10", "Tomo 2");

    const pages = await allPages(headers, "limit=2&sort=title");

    expect(pages.map(titlesOf)).toEqual([["abril rojo", "Ébano"], ["Tomo 2", "Tomo 10"], ["Zama"]]);
  });

  it("goes on in order through books with the same author and title", async () => {
    const { user, headers } = await bff.signUp();
    const ids: string[] = [];
    for (let i = 0; i < 5; i++) ids.push((await bff.addBook(user, { title: "Rayuela" })).id);

    const pages = await allPages(headers, "limit=2&sort=author");

    expect(pages.flatMap((page) => page.books.map((book) => book.id))).toEqual(ids.toReversed());
  });

  it("batches the loans, the longest out first", async () => {
    const { user, headers } = await bff.signUp();
    for (const [title, since] of [["B", "2026-02-01"], ["A", "2026-01-01"], ["C", "2026-03-01"]]) {
      await bff.addBook(user, { title, ownership: "lent", loan: { to: "Ana", since } });
    }

    const pages = await allPages(headers, "limit=2&ownership=lent&sort=lent");

    expect(pages.map(titlesOf)).toEqual([["A", "B"], ["C"]]);
  });

  it("searches and filters the whole library, and counts the matches and all the books", async () => {
    const { user, headers } = await readerWith("Más nuevo que nada");
    await bff.addBook(user, { title: "Bestiario", readingStatus: "read" });
    await bff.addBook(user, { title: "Otro", author: "Otra persona", readingStatus: "read" });
    await bff.addBook(user, { title: "Final del juego", readingStatus: "read" });
    await bff.addBook(user, { title: "Rayuela" });

    const filtered = await allPages(headers, "limit=1&status=read&author=julio+cortazar");
    expect(filtered.map(titlesOf)).toEqual([["Final del juego"], ["Bestiario"]]);
    expect(filtered[0]).toMatchObject({ total: 2, libraryTotal: 5 });

    const searched = await getPage(headers, "limit=1&q=cortazar");
    expect(searched).toMatchObject({ total: 4, libraryTotal: 5 });
    expect(await getPage(headers, "limit=1&q=quijote")).toEqual({
      books: [],
      total: 0,
      libraryTotal: 5,
      nextCursor: null,
    });
  });

  it("neither repeats nor skips books when others are added or deleted between batches", async () => {
    const { user, headers } = await readerWith("Uno", "Dos", "Tres", "Cuatro");

    const pages = await allPages(headers, "limit=2", async (page, index) => {
      if (index > 0) return;
      await bff.addBook(user, { title: "Recién llegado" });
      // The very book the cursor points at.
      await bff.library.removeBook(user.id, page.books[1].id);
    });

    expect(pages.map(titlesOf)).toEqual([["Cuatro", "Tres"], ["Dos", "Uno"]]);
  });

  it("counts only the session user's books", async () => {
    await readerWith("De otra persona");
    const { headers } = await readerWith("Mío");

    expect(await getPage(headers, "limit=10")).toMatchObject({ total: 1, libraryTotal: 1 });
  });

  it.each([
    ["a limit of zero", "limit=0"],
    ["a limit over 100", "limit=101"],
    ["a limit that isn't a number", "limit=many"],
    ["a cursor that isn't one", "limit=2&cursor=nope"],
    ["a cursor of something else", `limit=2&cursor=${Buffer.from('{"id":1}').toString("base64url")}`],
  ])("rejects %s with 400", async (_case, query) => {
    const { headers } = await bff.signUp();

    const response = await GET(jsonRequest("GET", `/api/books?${query}`, { headers }), routeContext());

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: { code: "INVALID_INPUT" } });
  });
});
