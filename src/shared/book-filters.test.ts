import { describe, expect, it } from "vitest";

import { activeFilterCount, type BookFilters, bookFiltersToSearchParams, readBookFilters } from "./book-filters";

describe("book filters in the URL", () => {
  it("round-trips every filter through the query string", () => {
    const filters: BookFilters = {
      q: "garcía",
      readingStatuses: ["read", "reading"],
      ownerships: ["owned"],
      categories: ["F", "D"],
      author: "Julio Cortázar",
      sort: "title",
    };

    const params = bookFiltersToSearchParams(filters);

    expect(params.toString()).toBe(
      "status=read&status=reading&ownership=owned&category=F&category=D&q=garc%C3%ADa&author=Julio+Cort%C3%A1zar&sort=title",
    );
    expect(readBookFilters(params)).toEqual(filters);
  });

  it("leaves out empty filters and the default order", () => {
    expect(bookFiltersToSearchParams({ q: "", sort: "newest", categories: [] }).toString()).toBe("");
  });

  it("drops invalid values from a typed URL instead of failing", () => {
    const params = new URLSearchParams("status=read&status=finished&category=ZZ&sort=rating&q=%20rayuela%20");

    expect(readBookFilters(params)).toEqual({ q: "rayuela", readingStatuses: ["read"] });
  });

  it("counts each chosen value as an active filter, but not the search or the order", () => {
    expect(
      activeFilterCount({ q: "x", sort: "title", readingStatuses: ["read", "reading"], categories: ["F"], author: "A" }),
    ).toBe(4);
  });
});
