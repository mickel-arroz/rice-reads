import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { jsonRequest, routeContext, startTestBff, type TestBff } from "@test/bff";

import { GET } from "./route";

let bff: TestBff;
beforeAll(async () => {
  bff = await startTestBff();
});
afterAll(() => bff.close());

const getAuthors = (headers: Headers) => GET(jsonRequest("GET", "/api/books/authors", { headers }), routeContext());

describe("GET /api/books/authors", () => {
  it("lists each author of the user's library once, alphabetically, ignoring case and accents", async () => {
    const { user, headers } = await bff.signUp();
    for (const author of ["Zadie Smith", "julio cortazar", "Julio Cortázar", "Álvaro Mutis"]) {
      await bff.addBook(user, { author });
    }
    const other = await bff.signUp();
    await bff.addBook(other.user, { author: "De otra persona" });

    const response = await getAuthors(headers);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ authors: ["Álvaro Mutis", "Julio Cortázar", "Zadie Smith"] });
  });

  it("responds 401 without a session", async () => {
    expect((await getAuthors(new Headers())).status).toBe(401);
  });
});
