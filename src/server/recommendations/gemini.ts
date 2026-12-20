import "server-only";

import { ApiError, GoogleGenAI, type GenerateContentParameters, type GenerateContentResponse } from "@google/genai";
import { z } from "zod";

import { bookLimits } from "@/shared/books";
import { categoryCodes } from "@/shared/categories";

import type { Locale } from "@/i18n/locale";

import { RecommendationProviderError, type RecommendationProvider, type RecommendationRequest } from "./provider";

/** The part of the `@google/genai` client the adapter uses (`ai.models`). */
export type GeminiModels = {
  generateContent(params: GenerateContentParameters): Promise<GenerateContentResponse>;
};

const maxRecommendations = 6;

/** The answer's contract. Gemini enforces the JSON schema's shape, not its lengths: Zod checks both. */
const answerSchema = z.object({
  recommendations: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(bookLimits.title),
        author: z.string().trim().min(1).max(bookLimits.author),
        categories: z.array(z.enum(categoryCodes)).min(1).max(3),
        synopsis: z.string().trim().min(1).max(bookLimits.description),
      }),
    )
    .min(1)
    .max(maxRecommendations),
});

/** The same contract as a JSON schema, which Gemini's structured output enforces (shape and enums). */
const answerJsonSchema = {
  type: "object",
  properties: {
    recommendations: {
      type: "array",
      minItems: 1,
      maxItems: maxRecommendations,
      items: {
        type: "object",
        properties: {
          title: { type: "string", description: "The title the book is published under" },
          author: { type: "string" },
          categories: {
            type: "array",
            items: { type: "string", enum: [...categoryCodes] },
            minItems: 1,
            maxItems: 3,
          },
          synopsis: { type: "string", description: "Two or three sentences" },
        },
        required: ["title", "author", "categories", "synopsis"],
      },
    },
  },
  required: ["recommendations"],
};

const languageNames: Record<Locale, string> = { es: "Spanish", en: "English" };

// The Thema main sections, so the model picks codes by meaning.
const themaSections =
  "A The Arts; C Language and Linguistics; D Biography, Literature and Literary studies; F Fiction; " +
  "G Reference, Information and Interdisciplinary subjects; J Society and Social Sciences; " +
  "K Economics, Finance, Business and Management; L Law; M Medicine and Nursing; N History and Archaeology; " +
  "P Mathematics and Science; Q Philosophy and Religion; R Earth Sciences, Geography, Environment, Planning; " +
  "S Sports and Active outdoor recreation; T Technology, Engineering, Agriculture, Industrial processes; " +
  "U Computing and Information Technology; V Health, Relationships and Personal development; " +
  "W Lifestyle, Hobbies and Leisure; X Graphic novels, Comic books, Manga, Cartoons; " +
  "Y Children's, Teenage and Educational";

function systemInstruction(locale: Locale): string {
  const language = languageNames[locale];
  return [
    "You are a well-read librarian who recommends what to read next.",
    `Recommend between 3 and ${maxRecommendations} real, published books that someone who read the given books would enjoy.`,
    "Never recommend a book whose title is in the list of books already in their library, nor another edition of it.",
    `Write every synopsis in ${language}, in two or three sentences, without spoilers.`,
    `Give each title as published in ${language} when such an edition exists, otherwise the original title.`,
    `Give each book one to three categories, by code, from these Thema main sections: ${themaSections}.`,
  ].join("\n");
}

function prompt({ history, excludeTitles }: RecommendationRequest): string {
  const lines = (items: string[]) => items.map((item) => `- ${item}`).join("\n");
  return [
    "Books I have read:",
    lines(history.map(({ title, author, categories }) => `${title}, by ${author} [${categories.join(", ")}]`)),
    "",
    "Books already in my library (do not recommend them):",
    lines(excludeTitles),
  ].join("\n");
}

/**
 * The recommendation provider backed by Google AI Studio (Gemini) with
 * structured output. Its answer is validated against the contract; anything
 * else is a controlled `RecommendationProviderError`.
 */
export function createGeminiRecommendationProvider({
  models,
  model,
}: {
  models: GeminiModels;
  model: string;
}): RecommendationProvider {
  return {
    async recommend(request) {
      const response = await models
        .generateContent({
          model,
          contents: prompt(request),
          config: {
            systemInstruction: systemInstruction(request.locale),
            responseMimeType: "application/json",
            responseJsonSchema: answerJsonSchema,
            temperature: 0.8,
            maxOutputTokens: 4096,
          },
        })
        .catch((error: unknown) => {
          throw asProviderError(error);
        });
      return parseAnswer(response.text);
    },
  };
}

/** The default model: a fast one included in Google AI Studio's free tier. */
export const defaultGeminiModel = "gemini-3.5-flash-lite";

/**
 * The Gemini provider for a Google AI Studio API key. It answers within 20 s
 * and doesn't retry, so the user hears back quickly (and quota isn't burned).
 */
export function connectGemini({ apiKey, model = defaultGeminiModel }: { apiKey: string; model?: string }) {
  const ai = new GoogleGenAI({ apiKey, httpOptions: { timeout: 20_000, retryOptions: { attempts: 1 } } });
  return createGeminiRecommendationProvider({ models: ai.models, model });
}

/**
 * The recommendations in the model's text, or a `failed` error when it's
 * missing (a blocked prompt), isn't JSON (prose, or cut off at the token
 * limit) or doesn't match the contract.
 */
function parseAnswer(text: string | undefined) {
  let json: unknown;
  try {
    json = JSON.parse(text ?? "");
  } catch (cause) {
    throw new RecommendationProviderError("failed", { cause });
  }
  const parsed = answerSchema.safeParse(json);
  if (!parsed.success) throw new RecommendationProviderError("failed", { cause: parsed.error });
  return parsed.data.recommendations;
}

/**
 * What a failed call means for the user: out of quota (429), a server error,
 * a timeout or no network is `unavailable` (retry later); any other API error
 * (bad key, bad request) is `failed`. Anything else is a bug and propagates.
 */
function asProviderError(error: unknown): unknown {
  if (error instanceof ApiError) {
    const failure = error.status === 429 || error.status >= 500 ? "unavailable" : "failed";
    return new RecommendationProviderError(failure, { cause: error });
  }
  const unreachable =
    error instanceof TypeError || (error instanceof Error && ["AbortError", "TimeoutError"].includes(error.name));
  return unreachable ? new RecommendationProviderError("unavailable", { cause: error }) : error;
}
