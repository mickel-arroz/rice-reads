import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import { jsonRequest, routeContext, startTestBff, type TestBff } from "@test/bff";

import { createMockRecommendationProvider } from "@/server/recommendations/mock";
import { RecommendationProviderError, type SummaryRequest } from "@/server/recommendations/provider";

import { POST } from "./route";

const mock = createMockRecommendationProvider();
let answer: (request: SummaryRequest) => Promise<string | null> = async () => "Un resumen.";
const asked: SummaryRequest[] = [];

let bff: TestBff;
beforeAll(async () => {
  bff = await startTestBff({
    recommendationProvider: {
      ...mock,
      summarize(request) {
        asked.push(request);
        return answer(request);
      },
    },
  });
});
afterEach(() => {
  answer = async () => "Un resumen.";
  asked.length = 0;
});
afterAll(() => bff.close());

const summarize = (headers: Headers, id: string) =>
  POST(jsonRequest("POST", `/api/books/${id}/summary`, { headers }), routeContext({ id }));

describe("POST /api/books/:id/summary", () => {
  it("writes the summary from the title and the author, and keeps it", async () => {
    const { user, headers } = await bff.signUp();
    const { id } = await bff.addBook(user);

    const response = await summarize(headers, id);

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ id, summary: "Un resumen.", summaryPending: false });
    expect(asked).toEqual([{ title: "Rayuela", author: "Julio Cortázar", locale: "es" }]);
    expect(await (await summarize(headers, id)).json()).toMatchObject({ summary: "Un resumen." });
    expect(asked).toHaveLength(1);
  });

  it("asks the AI once when asked twice at the same time", async () => {
    const { user, headers } = await bff.signUp();
    const { id } = await bff.addBook(user);

    await Promise.all([summarize(headers, id), summarize(headers, id)]);

    expect(asked).toHaveLength(1);
  });

  it("is dropped when the title or the author changes, and only then", async () => {
    const { user, headers } = await bff.signUp();
    const { id } = await bff.addBook(user);
    await summarize(headers, id);

    const same = await bff.library.updateBook(user.id, id, { title: "Rayuela", readingStatus: "reading" });
    expect(same).toMatchObject({ value: { summary: "Un resumen." } });
    const other = await bff.library.updateBook(user.id, id, { title: "Bestiario" });
    expect(other).toMatchObject({ value: { summary: null } });
  });

  it("answers 422 for a book the AI doesn't know, and 503 if it is down; both can be retried", async () => {
    const { user, headers } = await bff.signUp();
    const { id } = await bff.addBook(user);

    answer = async () => null;
    const unknown = await summarize(headers, id);
    expect(unknown.status).toBe(422);
    expect(await unknown.json()).toMatchObject({ error: { code: "BOOK_UNKNOWN_TO_AI" } });

    answer = async () => {
      throw new RecommendationProviderError("unavailable");
    };
    expect((await summarize(headers, id)).status).toBe(503);

    answer = async () => "Por\n\nfin.";
    expect(await (await summarize(headers, id)).json()).toMatchObject({ summary: "Por fin." });
  });

  it("takes 300 characters at most, whatever the AI writes", async () => {
    const { user, headers } = await bff.signUp();
    const { id } = await bff.addBook(user);
    answer = async () => "Una frase de veinticinco. ".repeat(20);

    const { summary } = await (await summarize(headers, id)).json();
    expect(summary.length).toBeLessThanOrEqual(300);
    expect(summary).toMatch(/veinticinco\.$/);
  });

  it("is only for the user's own books, with a session", async () => {
    const owner = await bff.signUp();
    const intruder = await bff.signUp();
    const { id } = await bff.addBook(owner.user);

    expect((await summarize(intruder.headers, id)).status).toBe(404);
    expect((await summarize(owner.headers, "not-a-uuid")).status).toBe(404);
    expect((await summarize(new Headers(), id)).status).toBe(401);
    expect(asked).toHaveLength(0);
  });
});
