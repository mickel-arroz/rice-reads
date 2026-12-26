import { describe, expect, it } from "vitest";

import {
  activeFilterCount,
  type BookFilters,
  bookFiltersToSearchParams,
  bookSorts,
  criterionOf,
  parseBookFilters,
  readBookFilters,
} from "./book-filters";

describe("book filters in the URL", () => {
  it("round-trips every filter through the query string", () => {
    const filters: BookFilters = {
      q: "garcía",
      readingStatuses: ["read", "reading"],
      ownerships: ["owned"],
      collections: ["7d9f1c52-3a4b-4c8e-9f0a-1b2c3d4e5f60"],
      authors: ["Julio Cortázar", "Juan Rulfo"],
      sort: "title",
    };

    const params = bookFiltersToSearchParams(filters);

    expect(params.toString()).toBe(
      "status=read&status=reading&ownership=owned&collection=7d9f1c52-3a4b-4c8e-9f0a-1b2c3d4e5f60&author=Julio+Cort%C3%A1zar&author=Juan+Rulfo&q=garc%C3%ADa&sort=title",
    );
    expect(readBookFilters(params)).toEqual(filters);
  });

  it("leaves out empty filters and the default order", () => {
    expect(bookFiltersToSearchParams({ q: "", sort: "newest", ownerships: [] }).toString()).toBe("");
  });

  it("drops invalid values from a typed URL instead of failing", () => {
    const params = new URLSearchParams("status=read&status=finished&collection=favoritos&sort=pages&q=%20rayuela%20");

    expect(readBookFilters(params)).toEqual({ q: "rayuela", readingStatuses: ["read"] });
  });

  it("counts each chosen value as an active filter, but not the search or the order", () => {
    expect(
      activeFilterCount({ q: "x", sort: "title", readingStatuses: ["read", "reading"], ownerships: ["owned"], authors: ["A", "B"] }),
    ).toBe(5);
  });
});

describe("book sorts", () => {
  it("accepts the loans order in the BFF but keeps it out of the user's choices", () => {
    expect(parseBookFilters(new URLSearchParams("ownership=lent&sort=lent"))).toMatchObject({ sort: "lent" });
    expect(bookSorts).not.toContain("lent");
  });

  it("knows what each order is by", () => {
    expect((["oldest", "title-desc", "author", "rating-asc", "lent"] as const).map(criterionOf)).toEqual([
      "added",
      "title",
      "author",
      "rating",
      "added",
    ]);
  });
});
