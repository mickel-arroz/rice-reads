import { describe, expect, it } from "vitest";

import { recommendationProviderFromEnv } from "./provider-from-env";

const request = {
  history: [{ title: "Cien años de soledad", author: "Gabriel García Márquez", categories: ["F" as const] }],
  excludeTitles: ["Cien años de soledad"],
  locale: "es" as const,
};

describe("recommendationProviderFromEnv", () => {
  it("uses the deterministic mock by default outside Vercel and with RECOMMENDATION_PROVIDER=mock", async () => {
    const byDefault = await recommendationProviderFromEnv({}).recommend(request);
    const explicit = await recommendationProviderFromEnv({ RECOMMENDATION_PROVIDER: "mock" }).recommend(request);

    expect(byDefault.length).toBeGreaterThan(0);
    expect(explicit).toEqual(byDefault);
  });

  it("needs GEMINI_API_KEY to use Gemini", () => {
    expect(() => recommendationProviderFromEnv({ RECOMMENDATION_PROVIDER: "gemini" })).toThrow(/GEMINI_API_KEY/);
    expect(
      recommendationProviderFromEnv({ RECOMMENDATION_PROVIDER: "gemini", GEMINI_API_KEY: "test-key" }),
    ).toHaveProperty("recommend");
  });

  it("defaults to Gemini on Vercel, so a deploy without GEMINI_API_KEY fails instead of serving the mock", () => {
    expect(() => recommendationProviderFromEnv({ VERCEL: "1" })).toThrow(/GEMINI_API_KEY/);
    expect(recommendationProviderFromEnv({ VERCEL: "1", GEMINI_API_KEY: "test-key" })).toHaveProperty("recommend");
  });

  it("still allows the mock on Vercel when asked for explicitly (e.g. a preview)", () => {
    expect(recommendationProviderFromEnv({ VERCEL: "1", RECOMMENDATION_PROVIDER: "mock" })).toHaveProperty("recommend");
  });

  it("rejects an unknown provider", () => {
    expect(() => recommendationProviderFromEnv({ RECOMMENDATION_PROVIDER: "openai" })).toThrow(/mock.*gemini/);
  });
});
