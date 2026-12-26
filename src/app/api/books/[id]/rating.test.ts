import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { jsonRequest, routeContext, startTestBff, type TestBff } from "@test/bff";

import { PATCH } from "./route";

let bff: TestBff;
beforeAll(async () => {
  bff = await startTestBff();
});
afterAll(() => bff.close());

const patchBook = (headers: Headers, id: string, json: unknown) =>
  PATCH(jsonRequest("PATCH", `/api/books/${id}`, { headers, json }), routeContext({ id }));

describe("a book's rating", () => {
  it.each(["read", "abandoned"] as const)("can be given, changed and removed on a book %s", async (readingStatus) => {
    const { user, headers } = await bff.signUp();
    const { id } = await bff.addBook(user, { readingStatus });

    const given = await patchBook(headers, id, { rating: { stars: 4.5, comment: "  Me gustó. " } });
    expect(given.status).toBe(200);
    expect(await given.json()).toMatchObject({ rating: { stars: 4.5, comment: "Me gustó." } });

    const changed = await patchBook(headers, id, { rating: { stars: 0.5, comment: "" } });
    expect(await changed.json()).toMatchObject({ rating: { stars: 0.5, comment: null } });

    expect(await (await patchBook(headers, id, { rating: null })).json()).toMatchObject({ rating: null });
  });

  it("can come with the change that finishes the book", async () => {
    const { user, headers } = await bff.signUp();
    const { id } = await bff.addBook(user);

    const response = await patchBook(headers, id, { readingStatus: "read", rating: { stars: 5 } });

    expect(await response.json()).toMatchObject({ readingStatus: "read", rating: { stars: 5, comment: null } });
  });

  it.each([
    ["pending", {}],
    ["being read", { readingStatus: "reading" }],
    ["wanted", { ownership: "wanted" }],
  ] as const)("is rejected on a book %s", async (_case, book) => {
    const { user, headers } = await bff.signUp();
    const { id } = await bff.addBook(user, book);

    const response = await patchBook(headers, id, { rating: { stars: 5 } });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: { code: "INVALID_STATUS" } });
  });

  it.each([
    ["no stars", { comment: "Bien." }],
    ["zero stars", { stars: 0 }],
    ["six stars", { stars: 6 }],
    ["a quarter of a star", { stars: 3.25 }],
    ["a comment that is too long", { stars: 3, comment: "x".repeat(1001) }],
  ])("is rejected with %s", async (_case, rating) => {
    const { user, headers } = await bff.signUp();
    const { id } = await bff.addBook(user, { readingStatus: "read" });

    expect((await patchBook(headers, id, { rating })).status).toBe(400);
  });
});
