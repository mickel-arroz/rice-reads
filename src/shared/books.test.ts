import { describe, expect, it } from "vitest";

import { loanToError } from "./books";

describe("loanToError", () => {
  it("accepts a name, ignoring the blanks around it", () => {
    expect(loanToError("  Ana ")).toBeNull();
    expect(loanToError("a".repeat(100))).toBeNull();
  });

  it("asks for a name when there is none", () => {
    expect(loanToError("")).toBe("lendToRequired");
    expect(loanToError("   ")).toBe("lendToRequired");
  });

  it("refuses a name longer than 100 characters", () => {
    expect(loanToError("a".repeat(101))).toBe("lendToTooLong");
    expect(loanToError(` ${"a".repeat(100)} `)).toBeNull();
  });
});
