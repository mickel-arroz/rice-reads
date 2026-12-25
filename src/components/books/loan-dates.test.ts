import { describe, expect, it } from "vitest";

import { formatLoanDay, localToday } from "./loan-dates";

describe("loan dates", () => {
  it("writes today as the local calendar day", () => {
    expect(localToday(new Date(2026, 2, 2, 23, 30))).toBe("2026-03-02");
  });

  it("formats a loan day in each language without shifting it", () => {
    expect(formatLoanDay("2026-03-02", "es")).toBe("2 mar 2026");
    expect(formatLoanDay("2026-03-02", "en")).toBe("Mar 2, 2026");
  });
});
