import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { startTestBff, type TestBff } from "@test/bff";

import { POST } from "../books/route";
import { GET } from "./route";

let bff: TestBff;
beforeAll(async () => {
  bff = await startTestBff();
});
afterAll(() => bff.close());

async function addBook(headers: Headers, body: object) {
  const response = await POST(
    new Request("http://localhost/api/books", {
      method: "POST",
      headers,
      body: JSON.stringify({ author: "Ursula K. Le Guin", ...body }),
    }),
  );
  return response.json();
}

const getLoans = (headers: Headers) => GET(new Request("http://localhost/api/loans", { headers }));

describe("GET /api/loans", () => {
  it("lists only the user's lent books, the longest out first, with to whom and since when", async () => {
    const { headers } = await bff.signUp();
    await addBook(headers, { title: "Terramar" });
    await addBook(headers, { title: "Los desposeídos", ownership: "sold" });
    const recent = await addBook(headers, {
      title: "La mano izquierda de la oscuridad",
      ownership: "lent",
      loan: { to: "Marta", since: "2026-02-20" },
    });
    const oldest = await addBook(headers, {
      title: "El nombre del mundo es bosque",
      ownership: "lent",
      loan: { to: "Pablo", since: "2025-11-03" },
    });
    const { headers: otherUser } = await bff.signUp();
    await addBook(otherUser, { title: "Lavinia", ownership: "lent", loan: { to: "Eva" } });

    const response = await getLoans(headers);

    expect(response.status).toBe(200);
    const { books } = await response.json();
    expect(books).toEqual([oldest, recent]);
    expect(books.map((book: { loan: unknown }) => book.loan)).toEqual([
      { to: "Pablo", since: "2025-11-03" },
      { to: "Marta", since: "2026-02-20" },
    ]);
  });

  it("is empty when nothing is lent", async () => {
    const { headers } = await bff.signUp();
    await addBook(headers, { title: "Terramar" });
    expect(await (await getLoans(headers)).json()).toEqual({ books: [] });
  });

  it("responds 401 without a session", async () => {
    expect((await getLoans(new Headers())).status).toBe(401);
  });
});
