import "server-only";

import { ApiError, GoogleGenAI, type GenerateContentParameters, type GenerateContentResponse } from "@google/genai";
import { z } from "zod";

import { aiTextLimits, recommendationSchema } from "@/shared/recommendations";

import type { Locale } from "@/i18n/locale";

import {
  RecommendationProviderError,
  type NextReadRequest,
  type ReadBook,
  type RecommendationProvider,
  type RecommendationRequest,
} from "./provider";

/** The part of the `@google/genai` client the adapter uses (`ai.models`). */
export type GeminiModels = {
  generateContent(params: GenerateContentParameters): Promise<GenerateContentResponse>;
};

const maxRecommendations = 6;

/** The answer's contract: Gemini enforces the JSON Schema's shape and enums, Zod also checks lengths. */
const answerSchema = z.object({
  recommendations: z.array(recommendationSchema).min(1).max(maxRecommendations),
});

const reasonSchema = z.string().trim().min(1).max(2000).describe("One or two sentences, addressed to the reader");

/** The next read, chosen from the reader's own books. */
const listedReadSchema = z.object({
  number: z.number().int().min(1).describe("The number of the chosen book in the list"),
  reason: reasonSchema,
});

/** The next read, when there's nothing left to read in the library. */
const newReadSchema = z.object({ book: recommendationSchema, reason: reasonSchema });

const summarySchema = z.object({
  known: z.boolean().describe("Whether you know this exact book"),
  summary: z.string().trim().max(2000).describe("One paragraph of about 45 words; empty if you don't know the book"),
});

/**
 * A contract as the JSON Schema of Gemini's structured output, derived
 * from Zod so the two never drift. Gemini supports only a subset of JSON
 * Schema: the keywords it doesn't know (string lengths, `$schema`) are dropped
 * here; Zod still checks them on the answer.
 */
function geminiSchema(schema: z.ZodType): unknown {
  return withoutKeywords(z.toJSONSchema(schema), ["$schema", "minLength", "maxLength"]);
}

export const answerJsonSchema = geminiSchema(answerSchema);

function withoutKeywords(schema: unknown, keywords: string[]): unknown {
  if (Array.isArray(schema)) return schema.map((item) => withoutKeywords(item, keywords));
  if (typeof schema !== "object" || schema === null) return schema;
  return Object.fromEntries(
    Object.entries(schema)
      .filter(([key]) => !keywords.includes(key))
      .map(([key, value]) => [key, withoutKeywords(value, keywords)]),
  );
}

const languageNames: Record<Locale, string> = { es: "Spanish", en: "English" };

const tasteInstruction =
  "Some books come with the reader's own rating, from 0.5 to 5 stars, and a comment on why. Those are their tastes: " +
  "weigh them above everything else, look for what they praised and avoid what bothered them.";

function systemInstruction(locale: Locale): string {
  const language = languageNames[locale];
  return [
    "You are a well-read librarian who recommends what to read next.",
    `Recommend between 3 and ${maxRecommendations} real, published books that someone who read the given books would enjoy.`,
    tasteInstruction,
    "Never recommend a book whose title is in the list of books already in their library, nor another edition of it.",
    `Write every synopsis in ${language}, in two or three sentences, without spoilers.`,
    `Give each title as published in ${language} when such an edition exists, otherwise the original title.`,
  ].join("\n");
}

/** The limit, said in words too: models count those better. What still overflows is cut before storing it. */
const atMost = (characters: number) =>
  `Never exceed ${characters} characters, spaces included (about ${Math.floor(characters / 7)} words): write complete sentences that fit.`;

/** The screen shows both next to the text: repeating them wastes its few lines. */
const noTitleNorAuthor =
  "Never mention the book's title or its author's name, which the reader already sees next to your text: " +
  "spend those words on the plot, the themes and what makes it worth reading.";

const lines = (items: string[]) => items.map((item) => `- ${item}`);

/** A read book with what the reader thought of it. */
function readLine({ title, author, rating }: ReadBook): string {
  const line = `${title}, by ${author}`;
  if (!rating) return line;
  const comment = rating.comment ? `: ${JSON.stringify(rating.comment)}` : "";
  return `${line} (${rating.stars}/5${comment})`;
}

function nextReadInstruction(locale: Locale, fromLibrary: boolean): string {
  const language = languageNames[locale];
  return [
    "You are a well-read librarian. A reader has just finished a book and asks which one to read next.",
    "If they are reading other books, the next one comes after those: make it follow them well.",
    tasteInstruction,
    ...(fromLibrary
      ? [
          "Choose exactly one book from the numbered list and answer with its number.",
          "If a book continues a series, respect its order: never choose a later volume before an earlier unread one.",
        ]
      : [
          "Choose exactly one real, published book that is not in their library, nor another edition of one that is.",
          `Give its title as published in ${language} when such an edition exists, otherwise the original title.`,
          `Write the synopsis in ${language}, in one or two sentences, without spoilers or line breaks. ${atMost(aiTextLimits.nextReadSynopsis)}`,
        ]),
    noTitleNorAuthor,
    `Give the reason in ${language}, in one or two short sentences without spoilers or line breaks, speaking to the reader about their tastes. ${atMost(fromLibrary ? aiTextLimits.nextRead : aiTextLimits.nextReadReason)}`,
  ].join("\n");
}

function nextReadPrompt({ finished, reading, history, candidates, excludeTitles }: NextReadRequest): string {
  const sections: [string, string[]][] = [
    ["I have just finished:", lines([readLine(finished)])],
    ["I am reading now:", lines(reading.map(({ title, author }) => `${title}, by ${author}`))],
    [
      "Books I read or gave up on:",
      lines(history.map((book) => `${readLine(book)}${book.abandoned ? " [gave up on it]" : ""}`)),
    ],
    candidates.length > 0
      ? ["Books to choose from:", candidates.map(({ title, author }, index) => `${index + 1}. ${title}, by ${author}`)]
      : ["Books already in my library (do not choose them):", lines(excludeTitles)],
  ];
  return sections
    .filter(([, items]) => items.length > 0)
    .map(([heading, items]) => [heading, ...items].join("\n"))
    .join("\n\n");
}

function summaryInstruction(locale: Locale): string {
  return [
    "You tell a reader what a book is about before they read it.",
    `Write a single paragraph in ${languageNames[locale]} of up to four lines: what it is about, the themes it touches or its main message.`,
    atMost(aiTextLimits.summary),
    noTitleNorAuthor,
    "Write it as one block of text: no line breaks, lists or headings.",
    "Never reveal the ending, twists or anything a reader would rather discover, and don't judge or sell the book.",
    "If you don't know this exact book, say so with `known` instead of guessing.",
  ].join("\n");
}

function prompt({ history, excludeTitles }: RecommendationRequest): string {
  return [
    "Books I have read:",
    ...lines(history.map(readLine)),
    "",
    "Books already in my library (do not recommend them):",
    ...lines(excludeTitles),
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
  /** What the model answers to `contents`, held to `schema`. */
  async function ask<Schema extends z.ZodType>(
    schema: Schema,
    systemInstruction: string,
    contents: string,
    temperature: number,
  ): Promise<z.output<Schema>> {
    const response = await models
      .generateContent({
        model,
        contents,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseJsonSchema: geminiSchema(schema),
          temperature,
          maxOutputTokens: 4096,
        },
      })
      .catch((error: unknown) => {
        throw asProviderError(error);
      });
    return parseAnswer(schema, response.text);
  }

  return {
    async recommend(request) {
      const answer = await ask(answerSchema, systemInstruction(request.locale), prompt(request), 0.8);
      return answer.recommendations;
    },

    async chooseNext(request) {
      const fromLibrary = request.candidates.length > 0;
      const instruction = nextReadInstruction(request.locale, fromLibrary);
      if (!fromLibrary) return ask(newReadSchema, instruction, nextReadPrompt(request), 0.6);
      const { number, reason } = await ask(listedReadSchema, instruction, nextReadPrompt(request), 0.6);
      if (number > request.candidates.length) throw new RecommendationProviderError("failed");
      return { candidate: number - 1, reason };
    },

    async summarize({ title, author, locale }) {
      const contents = `Title: ${title}\nAuthor: ${author}`;
      // Facts, not flair: a low temperature.
      const { known, summary } = await ask(summarySchema, summaryInstruction(locale), contents, 0.3);
      return known && summary ? summary : null;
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
 * The answer in the model's text, or a `failed` error when it's
 * missing (a blocked prompt), isn't JSON (prose, or cut off at the token
 * limit) or doesn't match the contract.
 */
function parseAnswer<Schema extends z.ZodType>(schema: Schema, text: string | undefined): z.output<Schema> {
  let json: unknown;
  try {
    json = JSON.parse(text ?? "");
  } catch (cause) {
    throw new RecommendationProviderError("failed", { cause });
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) throw new RecommendationProviderError("failed", { cause: parsed.error });
  return parsed.data;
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
