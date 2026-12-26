import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import { jsonRequest, routeContext, startTestBff, type TestBff, type TestSession } from "@test/bff";

import { createMockRecommendationProvider } from "@/server/recommendations/mock";
import {
  RecommendationProviderError,
  type NextReadRequest,
  type RecommendationProvider,
} from "@/server/recommendations/provider";
import type { NewBookInput } from "@/shared/books";
import type { NextRead } from "@/shared/recommendations";

import { POST as addBookRoute } from "./book/route";
import { GET, POST } from "./route";

const mock = createMockRecommendationProvider();
let answer: RecommendationProvider["chooseNext"] = (request) => mock.chooseNext(request);
const asked: NextReadRequest[] = [];
const coverUrl = "https://covers.example/1.jpg";

let bff: TestBff;
beforeAll(async () => {
  bff = await startTestBff({
    recommendationProvider: {
      ...mock,
      chooseNext(request) {
        asked.push(request);
        return answer(request);
      },
    },
    coverFinder: { find: async () => coverUrl, download: async () => null },
  });
});
afterEach(() => {
  answer = (request) => mock.chooseNext(request);
  asked.length = 0;
});
afterAll(() => bff.close());

const read = async (response: Promise<Response>): Promise<NextRead | null> => (await (await response).json()).nextRead;
const current = ({ headers }: TestSession) => read(GET(jsonRequest("GET", "/api/next-read", { headers }), routeContext()));
const choose = ({ headers }: TestSession) =>
  read(POST(jsonRequest("POST", "/api/next-read", { headers }), routeContext()));
const addSuggestion = ({ headers }: TestSession) =>
  addBookRoute(jsonRequest("POST", "/api/next-read/book", { headers }), routeContext());

/** A user whose library is `books` and who has just finished "Ficciones". */
async function readerWith(...books: Partial<NewBookInput>[]) {
  const session = await bff.signUp();
  for (const book of books) await bff.addBook(session.user, book);
  const { id } = await bff.addBook(session.user, { title: "Ficciones", author: "Jorge Luis Borges" });
  await bff.library.updateBook(session.user.id, id, { readingStatus: "read" });
  return { ...session, finishedId: id };
}

const pending = { title: "Rayuela" };
const wanted = { title: "Pedro Páramo", ownership: "wanted" } as const;

describe("/api/next-read", () => {
  it("is null, and asks nothing, until a book is marked as read", async () => {
    const session = await bff.signUp();
    const { id } = await bff.addBook(session.user, pending);
    await bff.library.updateBook(session.user.id, id, { readingStatus: "reading" });

    expect(await choose(session)).toBeNull();
    expect(asked).toHaveLength(0);
  });

  it("is requested by marking a book as read, but only a POST asks the AI, once", async () => {
    const reader = await readerWith(pending);

    expect(await current(reader)).toMatchObject({ status: "requested", finished: { title: "Ficciones" } });
    expect(asked).toHaveLength(0);

    const chosen = await choose(reader);
    expect(chosen).toMatchObject({ status: "ready", book: { title: "Rayuela" }, suggestion: null });
    expect(await choose(reader)).toEqual(chosen);
    expect(await current(reader)).toEqual(chosen);
    expect(asked).toHaveLength(1);
  });

  it("asks the AI once when two tabs ask at the same time", async () => {
    const reader = await readerWith(pending);

    await Promise.all([choose(reader), choose(reader)]);

    expect(asked).toHaveLength(1);
  });

  it("isn't requested again by editing a book already read", async () => {
    const reader = await readerWith(pending);
    await choose(reader);

    await bff.library.updateBook(reader.user.id, reader.finishedId, { rating: { stars: 5, comment: null } });
    await bff.library.updateBook(reader.user.id, reader.finishedId, { readingStatus: "read" });

    expect(await choose(reader)).toMatchObject({ status: "ready" });
    expect(asked).toHaveLength(1);
  });

  it("chooses among the unread books at hand before the wanted ones", async () => {
    const reader = await readerWith(wanted, pending, { title: "Prestado", ownership: "lent", loan: { to: "Ana" } });

    await choose(reader);

    expect(asked[0].candidates.map(({ title }) => title)).toEqual(["Rayuela"]);
  });

  it("chooses among the wanted books when nothing at hand is unread", async () => {
    const reader = await readerWith(wanted, { title: "Leído", readingStatus: "read" });

    expect(await choose(reader)).toMatchObject({ book: { title: "Pedro Páramo", ownership: "wanted" } });
  });

  it("tells the AI what the user thought and what they are reading, and says what it comes after", async () => {
    const reader = await readerWith(pending, { title: "Leyendo", readingStatus: "reading" }, { title: "Ulises" });
    const books = await bff.library.listBooks(reader.user.id);
    const ulises = books.find(({ title }) => title === "Ulises")!;
    await bff.library.updateBook(reader.user.id, ulises.id, {
      readingStatus: "abandoned",
      rating: { stars: 1, comment: "Muy largo." },
    });
    await bff.library.updateBook(reader.user.id, reader.finishedId, { rating: { stars: 4, comment: null } });

    expect(await choose(reader)).toMatchObject({ reading: [{ title: "Leyendo" }] });
    expect(asked[0]).toMatchObject({
      finished: { title: "Ficciones", rating: { stars: 4 } },
      history: [{ title: "Ulises", abandoned: true, rating: { stars: 1, comment: "Muy largo." } }],
      reading: [{ title: "Leyendo" }],
    });
  });

  it("suggests a book from outside when there's none left, and adds it as wanted only once", async () => {
    const reader = await readerWith();

    const chosen = await choose(reader);
    expect(chosen).toMatchObject({
      book: null,
      suggestion: { title: "La sombra del viento", author: "Carlos Ruiz Zafón", coverUrl },
    });

    const response = await addSuggestion(reader);
    expect(response.status).toBe(201);
    const book = await response.json();
    expect(book).toMatchObject({ title: "La sombra del viento", ownership: "wanted", readingStatus: null });
    expect((await (await addSuggestion(reader)).json()).id).toBe(book.id);
    // Its description stays word for word.
    if (chosen?.status !== "ready") throw new Error("The AI didn't choose");
    expect(chosen.about).toContain(chosen.suggestion?.synopsis);
    expect(await current(reader)).toMatchObject({ book: { id: book.id }, suggestion: null, about: chosen.about });
    expect(await bff.library.listBooks(reader.user.id)).toHaveLength(2);
  });

  it("takes 400 characters at most between the synopsis and the reason", async () => {
    const reader = await readerWith();
    const long = "Una frase de veinticinco. ".repeat(20);
    answer = async () => ({ book: { title: "Piranesi", author: "Susanna Clarke", synopsis: long }, reason: long });

    const chosen = await choose(reader);
    if (chosen?.status !== "ready") throw new Error("The AI didn't choose");
    expect(chosen.about.length).toBeLessThanOrEqual(400);
  });

  it("has nothing to add without a suggestion", async () => {
    const reader = await readerWith();

    expect((await addSuggestion(reader)).status).toBe(404);
  });

  it("fails, and can be retried, when the AI is down or suggests a book of the library", async () => {
    const reader = await readerWith();
    answer = async () => {
      throw new RecommendationProviderError("unavailable");
    };
    expect(await choose(reader)).toMatchObject({ status: "failed" });

    answer = async () => ({ book: { title: "FICCIONES", author: "Borges", synopsis: "Cuentos." }, reason: "Repetido." });
    expect(await choose(reader)).toMatchObject({ status: "failed" });

    answer = (request) => mock.chooseNext(request);
    expect(await choose(reader)).toMatchObject({ status: "ready" });
  });

  it("goes away once the chosen book is started", async () => {
    const reader = await readerWith(pending);
    const chosen = await choose(reader);
    if (chosen?.status !== "ready" || !chosen.book) throw new Error("No book was chosen");

    await bff.library.updateBook(reader.user.id, chosen.book.id, { readingStatus: "reading" });

    expect(await current(reader)).toBeNull();
  });

  it("is each user's own, and requires a session", async () => {
    await choose(await readerWith(pending));

    expect(await current(await bff.signUp())).toBeNull();
    expect((await GET(jsonRequest("GET", "/api/next-read"), routeContext())).status).toBe(401);
    expect((await POST(jsonRequest("POST", "/api/next-read"), routeContext())).status).toBe(401);
    expect((await addBookRoute(jsonRequest("POST", "/api/next-read/book"), routeContext())).status).toBe(401);
  });
});
