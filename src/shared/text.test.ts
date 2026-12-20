import { describe, expect, it } from "vitest";

import { compareText, normalizeText } from "./text";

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
