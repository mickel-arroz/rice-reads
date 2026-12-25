import { describe, expect, it } from "vitest";

import { applyStatusChange, initialStatus, type BookStatus } from "./book-status";

const today = "2026-03-05";

const owned: BookStatus = { readingStatus: "read", ownership: "owned", loan: null };
const wanted: BookStatus = { readingStatus: null, ownership: "wanted", loan: null };
const lent: BookStatus = { readingStatus: "read", ownership: "lent", loan: { to: "Ana", since: "2026-01-10" } };

describe("applyStatusChange", () => {
  it("a new book is pending and in my library", () => {
    expect(applyStatusChange(initialStatus, {}, today)).toEqual({
      ok: true,
      value: { readingStatus: "pending", ownership: "owned", loan: null },
    });
  });

  describe("a wanted book has no reading status", () => {
    it("drops the reading status when a book becomes wanted", () => {
      expect(applyStatusChange(owned, { ownership: "wanted" }, today)).toEqual({ ok: true, value: wanted });
    });

    it("rejects giving a wanted book a reading status", () => {
      expect(applyStatusChange(wanted, { readingStatus: "reading" }, today)).toEqual({
        ok: false,
        error: "wantedHasNoReadingStatus",
      });
      expect(applyStatusChange(initialStatus, { ownership: "wanted", readingStatus: "read" }, today)).toEqual({
        ok: false,
        error: "wantedHasNoReadingStatus",
      });
    });

    it("accepts an explicit null reading status for a wanted book", () => {
      expect(applyStatusChange(initialStatus, { ownership: "wanted", readingStatus: null }, today)).toEqual({
        ok: true,
        value: wanted,
      });
    });
  });

  describe("a book I have always has a reading status", () => {
    it("leaves a wanted book pending when it enters my library", () => {
      expect(applyStatusChange(wanted, { ownership: "owned" }, today)).toEqual({
        ok: true,
        value: { readingStatus: "pending", ownership: "owned", loan: null },
      });
    });

    it("keeps a reading status sent along with leaving the wish list", () => {
      expect(applyStatusChange(wanted, { ownership: "owned", readingStatus: "read" }, today)).toEqual({
        ok: true,
        value: { readingStatus: "read", ownership: "owned", loan: null },
      });
    });

    it("rejects clearing the reading status of a book that isn't wanted", () => {
      expect(applyStatusChange(owned, { readingStatus: null }, today)).toEqual({
        ok: false,
        error: "readingStatusRequired",
      });
    });

    it("changes the reading status alone", () => {
      expect(applyStatusChange(owned, { readingStatus: "abandoned" }, today)).toEqual({
        ok: true,
        value: { ...owned, readingStatus: "abandoned" },
      });
    });
  });

  describe("a lent book has a loan", () => {
    it("lends a book to someone since today by default", () => {
      expect(applyStatusChange(owned, { ownership: "lent", loan: { to: "Luis" } }, today)).toEqual({
        ok: true,
        value: { readingStatus: "read", ownership: "lent", loan: { to: "Luis", since: today } },
      });
    });

    it("lends a book since the date given", () => {
      expect(
        applyStatusChange(owned, { ownership: "lent", loan: { to: "Luis", since: "2026-02-01" } }, today),
      ).toEqual({
        ok: true,
        value: { readingStatus: "read", ownership: "lent", loan: { to: "Luis", since: "2026-02-01" } },
      });
    });

    it("rejects lending a book without saying to whom", () => {
      expect(applyStatusChange(owned, { ownership: "lent" }, today)).toEqual({
        ok: false,
        error: "loanRequired",
      });
      expect(applyStatusChange(lent, { loan: null }, today)).toEqual({ ok: false, error: "loanRequired" });
    });

    it("rejects a loan for a book that isn't lent", () => {
      expect(applyStatusChange(owned, { loan: { to: "Luis" } }, today)).toEqual({
        ok: false,
        error: "loanOnlyWhenLent",
      });
      expect(applyStatusChange(lent, { ownership: "sold", loan: { to: "Luis" } }, today)).toEqual({
        ok: false,
        error: "loanOnlyWhenLent",
      });
    });

    it("keeps the loan when only the reading status changes", () => {
      expect(applyStatusChange(lent, { readingStatus: "reading" }, today)).toEqual({
        ok: true,
        value: { ...lent, readingStatus: "reading" },
      });
    });

    it("corrects who has the book without resetting since when", () => {
      expect(applyStatusChange(lent, { loan: { to: "Ana María" } }, today)).toEqual({
        ok: true,
        value: { ...lent, loan: { to: "Ana María", since: "2026-01-10" } },
      });
    });

    it("lends a wanted book as pending", () => {
      expect(applyStatusChange(wanted, { ownership: "lent", loan: { to: "Luis" } }, today)).toEqual({
        ok: true,
        value: { readingStatus: "pending", ownership: "lent", loan: { to: "Luis", since: today } },
      });
    });
  });

  describe("leaving lent clears the loan", () => {
    it("returns a book to my library without the loan, still read", () => {
      expect(applyStatusChange(lent, { ownership: "owned" }, today)).toEqual({ ok: true, value: owned });
    });

    it("sells a lent book without losing that it was read", () => {
      expect(applyStatusChange(lent, { ownership: "sold" }, today)).toEqual({
        ok: true,
        value: { readingStatus: "read", ownership: "sold", loan: null },
      });
    });
  });
});
