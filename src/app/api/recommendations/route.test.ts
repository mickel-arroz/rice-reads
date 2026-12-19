import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import { startTestBff, type TestBff } from "@test/bff";

import { createMockRecommendationProvider } from "@/server/recommendations/mock";
import {
  RecommendationProviderError,
  type RecommendationProvider,
  type RecommendationRequest,
} from "@/server/recommendations/provider";
import type { Recommendation } from "@/shared/recommendations";

import { POST as addBookRoute } from "../books/route";
import { POST } from "./route";

// The BFF runs with the deterministic mock provider, as in E2E; a test can
// script another answer (an AI that ignores the exclusions, or one that fails).
const mock = createMockRecommendationProvider();
let answer: RecommendationProvider["recommend"] = (request) => mock.recommend(request);
const asked: RecommendationRequest[] = [];
const provider: RecommendationProvider = {
  recommend(request) {
    asked.push(request);
    return answer(request);
  },
};

let bff: TestBff;
beforeAll(async () => {
  bff = await startTestBff({ recommendationProvider: provider });
});
afterEach(() => {
  answer = (request) => mock.recommend(request);
  asked.length = 0;
});
afterAll(() => bff.close());

async function addBook(headers: Headers, book: object) {
  const response = await addBookRoute(
    new Request("http://localhost/api/books", { method: "POST", headers, body: JSON.stringify(book) }),
  );
  expect(response.status).toBe(201);
  return response.json();
}

function recommend(headers: Headers, language = "es") {
  const withLanguage = new Headers(headers);
  withLanguage.set("accept-language", language);
  return POST(new Request("http://localhost/api/recommendations", { method: "POST", headers: withLanguage }));
}

async function readerWithHistory() {
  const session = await bff.signUp();
  await addBook(session.headers, {
    title: "Cien años de soledad",
    author: "Gabriel García Márquez",
    categories: ["F"],
    readingStatus: "read",
  });
  return session;
}

describe("POST /api/recommendations", () => {
  it("recommends books with title, author, Thema categories and synopsis from the reading history", async () => {
    const { headers } = await readerWithHistory();

    const response = await recommend(headers);

    expect(response.status).toBe(200);
    const { recommendations } = await response.json();
    expect(recommendations.length).toBeGreaterThan(0);
    for (const recommendation of recommendations) {
      expect(recommendation).toEqual({
        title: expect.any(String),
        author: expect.any(String),
        categories: expect.arrayContaining([expect.stringMatching(/^[A-Z]$/)]),
        synopsis: expect.any(String),
      });
    }
    expect(recommendations[0]).toMatchObject({ title: "La sombra del viento", author: "Carlos Ruiz Zafón" });
  });

  it("asks the provider with the read books only, every title of the library and the app's language", async () => {
    const { headers } = await readerWithHistory();
    await addBook(headers, { title: "Rayuela", author: "Julio Cortázar", readingStatus: "reading" });
    await addBook(headers, { title: "Ficciones", author: "Jorge Luis Borges", readingStatus: "read", ownership: "lent", loan: { to: "Ana" } });
    await addBook(headers, { title: "Pedro Páramo", author: "Juan Rulfo", ownership: "wanted" });
    const { headers: someoneElse } = await bff.signUp();
    await addBook(someoneElse, { title: "Dune", author: "Frank Herbert", readingStatus: "read" });

    await recommend(headers, "en-US,en;q=0.9");

    expect(asked).toHaveLength(1);
    const [request] = asked;
    expect(request.locale).toBe("en");
    expect(request.history).toEqual(
      expect.arrayContaining([
        { title: "Cien años de soledad", author: "Gabriel García Márquez", categories: ["F"] },
        { title: "Ficciones", author: "Jorge Luis Borges", categories: [] },
      ]),
    );
    expect(request.history).toHaveLength(2);
    expect([...request.excludeTitles].sort()).toEqual(["Cien años de soledad", "Ficciones", "Pedro Páramo", "Rayuela"]);
  });

  it("answers in the app's language", async () => {
    const { headers } = await readerWithHistory();

    const spanish = await (await recommend(headers, "es")).json();
    const english = await (await recommend(headers, "en")).json();

    expect(spanish.recommendations[0].synopsis).toMatch(/Barcelona/);
    expect(english.recommendations[0]).toMatchObject({ title: "The Shadow of the Wind" });
    expect(english.recommendations[0].synopsis).not.toBe(spanish.recommendations[0].synopsis);
  });

  it("never returns a book already in the library, even if the AI suggests it", async () => {
    const { headers } = await readerWithHistory();
    await addBook(headers, { title: "Rayuela", author: "Julio Cortázar", ownership: "wanted" });
    const suggestion = (title: string): Recommendation => ({
      title,
      author: "Someone",
      categories: ["F"],
      synopsis: "A synopsis.",
    });
    answer = async () => [suggestion("RAYUELA"), suggestion("Cien anos de soledad "), suggestion("Pedro Páramo")];

    const response = await recommend(headers);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ recommendations: [suggestion("Pedro Páramo")] });
  });

  it("explains that it needs read books when the reading history is empty", async () => {
    const { headers } = await bff.signUp();
    await addBook(headers, { title: "Rayuela", author: "Julio Cortázar", readingStatus: "reading" });

    const response = await recommend(headers);

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      error: { code: "NO_READING_HISTORY", message: expect.stringMatching(/leídos/) },
    });
    expect(asked).toHaveLength(0);
  });

  it("answers 503 when the AI is unavailable or out of quota", async () => {
    const { headers } = await readerWithHistory();
    answer = async () => {
      throw new RecommendationProviderError("unavailable");
    };

    const response = await recommend(headers, "en");

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      error: { code: "RECOMMENDATIONS_UNAVAILABLE", message: expect.stringMatching(/later/) },
    });
  });

  it("answers 502 when the AI answers outside the contract", async () => {
    const { headers } = await readerWithHistory();
    answer = async () => {
      throw new RecommendationProviderError("failed");
    };

    const response = await recommend(headers);

    expect(response.status).toBe(502);
    expect(await response.json()).toMatchObject({ error: { code: "RECOMMENDATIONS_FAILED" } });
  });

  it("adds an accepted recommendation as a wanted book, which is no longer recommended", async () => {
    const { headers } = await readerWithHistory();
    const [first] = (await (await recommend(headers)).json()).recommendations as Recommendation[];

    const book = await addBook(headers, {
      title: first.title,
      author: first.author,
      categories: first.categories,
      description: first.synopsis,
      ownership: "wanted",
    });

    expect(book).toMatchObject({
      title: first.title,
      author: first.author,
      categories: first.categories,
      description: first.synopsis,
      ownership: "wanted",
      readingStatus: null,
    });
    const { recommendations } = await (await recommend(headers)).json();
    expect(recommendations.map((r: Recommendation) => r.title)).not.toContain(first.title);
  });

  it("requires a session", async () => {
    const response = await POST(new Request("http://localhost/api/recommendations", { method: "POST" }));

    expect(response.status).toBe(401);
  });
});
