import { readFileSync } from "node:fs";
import { join } from "node:path";

import { ApiError, GenerateContentResponse, type GenerateContentParameters } from "@google/genai";
import { describe, expect, it } from "vitest";

import { answerJsonSchema, createGeminiRecommendationProvider } from "./gemini";
import type { NextReadRequest, RecommendationRequest } from "./provider";

// Responses in the shape the Gemini API sends them (`generateContent`), kept in
// test/fixtures/gemini so the adapter is tested against what the SDK hands it.
const fixture = (name: string) =>
  JSON.parse(readFileSync(join(process.cwd(), "test", "fixtures", "gemini", `${name}.json`), "utf8"));

function recorded(name: string): GenerateContentResponse {
  return Object.assign(new GenerateContentResponse(), fixture(name));
}

/** The error the SDK throws for a recorded HTTP error: status plus the JSON body as message. */
function recordedError(name: string): ApiError {
  const { status, body } = fixture(name);
  return new ApiError({ status, message: JSON.stringify(body) });
}

const request: RecommendationRequest = {
  history: [
    { title: "Cien años de soledad", author: "Gabriel García Márquez", rating: { stars: 5, comment: "Macondo" } },
    { title: "Ficciones", author: "Jorge Luis Borges" },
  ],
  excludeTitles: ["Cien años de soledad", "Ficciones", "Rayuela"],
  locale: "es",
};

/** A provider whose model answers with `answer`, recording what it was asked. */
function providerAnswering(answer: () => Promise<GenerateContentResponse>) {
  const calls: GenerateContentParameters[] = [];
  const provider = createGeminiRecommendationProvider({
    models: {
      generateContent: (params) => {
        calls.push(params);
        return answer();
      },
    },
    model: "gemini-3.5-flash-lite",
  });
  return { provider, calls };
}

describe("Gemini recommendation provider", () => {
  it("returns the recommendations of a valid structured answer", async () => {
    const { provider } = providerAnswering(async () => recorded("valid"));

    const recommendations = await provider.recommend(request);

    expect(recommendations).toEqual([
      {
        title: "Pedro Páramo",
        author: "Juan Rulfo",
        synopsis:
          "Juan Preciado viaja a Comala para buscar a su padre y encuentra un pueblo habitado por murmullos y fantasmas.",
      },
      {
        title: "La invención de Morel",
        author: "Adolfo Bioy Casares",
        synopsis:
          "Un fugitivo llega a una isla desierta donde unos visitantes misteriosos repiten, día tras día, la misma semana.",
      },
      {
        title: "Rayuela",
        author: "Julio Cortázar",
        synopsis: "Horacio Oliveira deambula entre París y Buenos Aires en una novela que puede leerse en más de un orden.",
      },
    ]);
  });

  it.each([
    ["prose instead of JSON", "not-json"],
    ["a recommendation without synopsis", "missing-synopsis"],
    ["JSON cut off at the token limit", "truncated"],
    ["a blocked prompt with no candidates", "blocked"],
  ])("rejects %s as a controlled failure", async (_case, fixture) => {
    const { provider } = providerAnswering(async () => recorded(fixture));

    await expect(provider.recommend(request)).rejects.toMatchObject({
      name: "RecommendationProviderError",
      failure: "failed",
    });
  });

  it.each([
    ["the quota is exhausted (429)", "error-429-quota"],
    ["the model is overloaded (503)", "error-503-overloaded"],
    ["the API fails (500)", "error-500-internal"],
  ])("reports the AI as unavailable when %s", async (_case, fixture) => {
    const { provider } = providerAnswering(() => Promise.reject(recordedError(fixture)));

    await expect(provider.recommend(request)).rejects.toMatchObject({ failure: "unavailable" });
  });

  it.each([
    ["the API key is invalid (400)", "error-400-invalid-key"],
    ["the caller isn't allowed (403)", "error-403-permission"],
  ])("reports a failure when %s", async (_case, fixture) => {
    const { provider } = providerAnswering(() => Promise.reject(recordedError(fixture)));

    await expect(provider.recommend(request)).rejects.toMatchObject({ failure: "failed" });
  });

  it("reports the AI as unavailable when the request times out or can't reach it", async () => {
    const timedOut = providerAnswering(() =>
      Promise.reject(new DOMException("This operation was aborted", "AbortError")),
    );
    const offline = providerAnswering(() => Promise.reject(new TypeError("fetch failed")));

    await expect(timedOut.provider.recommend(request)).rejects.toMatchObject({ failure: "unavailable" });
    await expect(offline.provider.recommend(request)).rejects.toMatchObject({ failure: "unavailable" });
  });

  it("asks for structured JSON from the reading history, without the library's titles, in the app's language", async () => {
    const { provider, calls } = providerAnswering(async () => recorded("valid"));

    await provider.recommend({ ...request, locale: "en" });

    const [{ model, contents, config }] = calls;
    expect(model).toBe("gemini-3.5-flash-lite");
    expect(config?.responseMimeType).toBe("application/json");
    const prompt = `${config?.systemInstruction}\n${contents}`;
    expect(prompt).toContain("Cien años de soledad");
    expect(prompt).toContain("Gabriel García Márquez");
    expect(prompt).toContain('(5/5: "Macondo")');
    expect(prompt).toContain("Rayuela");
    expect(prompt).toContain("English");
    expect(prompt).not.toContain("Spanish");
  });
});

/** The model answers with `json`. */
const answering = (json: unknown) =>
  providerAnswering(async () =>
    Object.assign(new GenerateContentResponse(), {
      candidates: [{ content: { role: "model", parts: [{ text: JSON.stringify(json) }] } }],
    }),
  );

describe("the next read", () => {
  const nextRead: NextReadRequest = {
    finished: { title: "Ficciones", author: "Jorge Luis Borges", rating: { stars: 4, comment: null } },
    history: [{ title: "Ulises", author: "James Joyce", abandoned: true }],
    reading: [{ title: "Pedro Páramo", author: "Juan Rulfo" }],
    candidates: [
      { title: "Rayuela", author: "Julio Cortázar" },
      { title: "Bestiario", author: "Julio Cortázar" },
    ],
    excludeTitles: ["Ficciones", "Rayuela", "Bestiario"],
    locale: "es",
  };

  it("is one of the numbered candidates", async () => {
    const { provider, calls } = answering({ number: 2, reason: "Sigue con cuentos." });

    expect(await provider.chooseNext(nextRead)).toEqual({ candidate: 1, reason: "Sigue con cuentos." });
    expect(calls[0].contents).toContain("2. Bestiario, by Julio Cortázar");
    expect(calls[0].contents).toContain("Ficciones, by Jorge Luis Borges (4/5)");
    expect(calls[0].contents).toContain("Ulises, by James Joyce [gave up on it]");
    expect(calls[0].contents).toContain("Pedro Páramo, by Juan Rulfo");
  });

  it("fails if the number isn't in the list", async () => {
    const { provider } = answering({ number: 3, reason: "No existe." });

    await expect(provider.chooseNext(nextRead)).rejects.toMatchObject({ failure: "failed" });
  });

  it("is a book from outside when there's nothing to choose from", async () => {
    const book = { title: "Piranesi", author: "Susanna Clarke", synopsis: "Una casa infinita." };
    const { provider, calls } = answering({ book, reason: "Fantasía breve." });

    expect(await provider.chooseNext({ ...nextRead, candidates: [] })).toEqual({ book, reason: "Fantasía breve." });
    expect(calls[0].contents).toContain("do not choose them");
    expect(calls[0].config?.systemInstruction).toContain("as published in Spanish");
  });
});

describe("the summary", () => {
  const book = { title: "Rayuela", author: "Julio Cortázar", locale: "es" as const };

  it("is a paragraph without spoilers, in the app's language", async () => {
    const { provider, calls } = answering({ known: true, summary: "París y Buenos Aires." });

    expect(await provider.summarize(book)).toBe("París y Buenos Aires.");
    expect(calls[0].config?.systemInstruction).toMatch(
      /paragraph in Spanish[\s\S]*Never mention the book's title or its author[\s\S]*Never reveal the ending/,
    );
  });

  it("is null when the model doesn't know the book, instead of a guess", async () => {
    const { provider } = answering({ known: false, summary: "" });

    expect(await provider.summarize(book)).toBeNull();
  });
});

describe("answerJsonSchema", () => {
  it("mirrors the Zod contract without the keywords Gemini doesn't support", () => {
    const schema = JSON.stringify(answerJsonSchema);

    expect(schema).toContain('"required":["title","author","synopsis"]');
    expect(schema).toContain('"maxItems":6');
    expect(schema).toContain('"description":"Two or three sentences"');
    expect(schema).not.toMatch(/\$schema|minLength|maxLength/);
  });
});
