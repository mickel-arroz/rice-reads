import { describe, expect, it } from "vitest";

import { localToday } from "./loan-dates";

describe("localToday", () => {
  it("is the local calendar day, even late at night", () => {
    expect(localToday(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
    expect(localToday(new Date(2026, 11, 31, 0, 1))).toBe("2026-12-31");
  });
});
