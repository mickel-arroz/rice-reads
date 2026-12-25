import { readFileSync } from "node:fs";
import { join } from "node:path";

import { ApiError, GenerateContentResponse, type GenerateContentParameters } from "@google/genai";
import { describe, expect, it } from "vitest";

import { answerJsonSchema, createGeminiRecommendationProvider } from "./gemini";
import type { RecommendationRequest } from "./provider";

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
    { title: "Cien años de soledad", author: "Gabriel García Márquez", categories: ["F"] },
    { title: "Ficciones", author: "Jorge Luis Borges", categories: ["D", "F"] },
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
        categories: ["F"],
        synopsis:
          "Juan Preciado viaja a Comala para buscar a su padre y encuentra un pueblo habitado por murmullos y fantasmas.",
      },
      {
        title: "La invención de Morel",
        author: "Adolfo Bioy Casares",
        categories: ["F"],
        synopsis:
          "Un fugitivo llega a una isla desierta donde unos visitantes misteriosos repiten, día tras día, la misma semana.",
      },
      {
        title: "Rayuela",
        author: "Julio Cortázar",
        categories: ["F"],
        synopsis: "Horacio Oliveira deambula entre París y Buenos Aires en una novela que puede leerse en más de un orden.",
      },
    ]);
  });

  it.each([
    ["prose instead of JSON", "not-json"],
    ["a recommendation without synopsis", "missing-synopsis"],
    ["a category that isn't a Thema main section", "unknown-category"],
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
    expect(JSON.stringify(config?.responseJsonSchema)).toContain('"enum":["A","C","D","F","G"');
    const prompt = `${config?.systemInstruction}\n${contents}`;
    expect(prompt).toContain("Cien años de soledad");
    expect(prompt).toContain("Gabriel García Márquez");
    expect(prompt).toContain("Rayuela");
    expect(prompt).toContain("English");
    expect(prompt).not.toContain("Spanish");
  });
});

describe("answerJsonSchema", () => {
  it("mirrors the Zod contract without the keywords Gemini doesn't support", () => {
    const schema = JSON.stringify(answerJsonSchema);

    expect(schema).toContain('"required":["title","author","categories","synopsis"]');
    expect(schema).toContain('"maxItems":6');
    expect(schema).toContain('"description":"Two or three sentences"');
    expect(schema).not.toMatch(/\$schema|minLength|maxLength/);
  });
});
