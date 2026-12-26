import { describe, expect, it } from "vitest";

import { compareText, normalizeText, singleParagraph } from "./text";

describe("normalizeText", () => {
  it("drops case, accents and surrounding spaces", () => {
    expect(normalizeText("  García MÁRQUEZ ")).toBe("garcia marquez");
    expect(normalizeText("Pedro Páramo")).toBe(normalizeText("pedro paramo"));
  });
});

describe("compareText", () => {
  it("ignores case and accents", () => {
    expect(compareText("Álvaro", "alvaro")).toBe(0);
  });

  it("orders numbers numerically", () => {
    expect(["Tomo 10", "Tomo 2"].toSorted(compareText)).toEqual(["Tomo 2", "Tomo 10"]);
  });
});

describe("singleParagraph", () => {
  it("joins the lines of a text that fits", () => {
    expect(singleParagraph(" Por\n\nfin. ", 8)).toBe("Por fin.");
  });

  it("quotes with double quotes, whatever the AI used", () => {
    expect(singleParagraph("Como \u00abRayuela\u00bb y \u201cFicciones\u201d.", 50)).toBe('Como "Rayuela" y "Ficciones".');
  });

  it("cuts a longer one after its last whole sentence", () => {
    expect(singleParagraph("Un viaje largo. Una casa vacía. Y un final que no cabe.", 40)).toBe("Un viaje largo. Una casa vacía.");
  });

  it("cuts after a word when no sentence fits", () => {
    const cut = singleParagraph("Una sola frase, larguísima, que no termina nunca", 28);
    expect(cut).toBe("Una sola frase, larguísima…");
    expect(singleParagraph("x".repeat(50), 20)).toHaveLength(20);
  });
});
