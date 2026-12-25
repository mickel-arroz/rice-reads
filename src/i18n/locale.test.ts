import { describe, expect, it } from "vitest";

import { resolveLocale } from "./locale";

describe("resolveLocale", () => {
  it("keeps the language the user picked, whatever the browser says", () => {
    expect(resolveLocale({ saved: "en", acceptLanguage: "es-VE,es;q=0.9" })).toBe("en");
    expect(resolveLocale({ saved: "es", acceptLanguage: "en-US,en;q=0.9" })).toBe("es");
  });

  it("follows the browser when the user has not picked a language", () => {
    expect(resolveLocale({ acceptLanguage: "en-US,en;q=0.9" })).toBe("en");
    expect(resolveLocale({ acceptLanguage: "es-VE,es;q=0.9,en;q=0.8" })).toBe("es");
  });

  it("honours the browser's quality weights over header order", () => {
    expect(resolveLocale({ acceptLanguage: "es;q=0.5,en-GB;q=0.8" })).toBe("en");
  });

  it("skips browser languages the app does not offer", () => {
    expect(resolveLocale({ acceptLanguage: "fr-FR,fr;q=0.9,en;q=0.7,es;q=0.6" })).toBe("en");
  });

  it("ignores a saved value that is not a supported language", () => {
    expect(resolveLocale({ saved: "de", acceptLanguage: "en" })).toBe("en");
  });

  it("falls back to Spanish when nothing matches", () => {
    expect(resolveLocale({ acceptLanguage: "fr-FR,de;q=0.8" })).toBe("es");
    expect(resolveLocale({ acceptLanguage: null })).toBe("es");
    expect(resolveLocale({})).toBe("es");
    expect(resolveLocale({ acceptLanguage: "*" })).toBe("es");
  });
});
