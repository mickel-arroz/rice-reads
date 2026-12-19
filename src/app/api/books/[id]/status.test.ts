import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { startTestBff, type TestBff } from "@test/bff";

import { POST } from "../route";
import { GET, PATCH } from "./route";

// The reading status, ownership and loan rules, end to end through the BFF.

let bff: TestBff;
let headers: Headers;
beforeAll(async () => {
  bff = await startTestBff();
  ({ headers } = await bff.signUp());
});
afterAll(() => bff.close());

const url = (id: string) => `http://localhost/api/books/${id}`;
const context = (id: string) => ({ params: Promise.resolve({ id }) });

function postBook(body: object) {
  return POST(
    new Request("http://localhost/api/books", {
      method: "POST",
      headers,
      body: JSON.stringify({ title: "Rayuela", author: "Julio Cortázar", ...body }),
    }),
  );
}

async function addBook(body: object = {}) {
  const response = await postBook(body);
  expect(response.status).toBe(201);
  return response.json();
}

function patchBook(id: string, body: unknown) {
  return PATCH(new Request(url(id), { method: "PATCH", headers, body: JSON.stringify(body) }), context(id));
}

async function getBook(id: string) {
  return (await GET(new Request(url(id), { headers }), context(id))).json();
}

async function expectInvalidStatus(response: Response) {
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error: { code: "INVALID_STATUS", message: expect.any(String) } });
}

/** Today's date as `YYYY-MM-DD`, in UTC (as the server sees it). */
const todayUtc = () => new Date().toISOString().slice(0, 10);

describe("adding a book", () => {
  it("is pending and in my library by default", async () => {
    expect(await addBook()).toMatchObject({ readingStatus: "pending", ownership: "owned", loan: null });
  });

  it("can be added as wanted, without a reading status", async () => {
    expect(await addBook({ ownership: "wanted" })).toMatchObject({
      readingStatus: null,
      ownership: "wanted",
      loan: null,
    });
  });

  it("rejects a wanted book with a reading status", async () => {
    await expectInvalidStatus(await postBook({ ownership: "wanted", readingStatus: "read" }));
  });

  it("can be added as lent, which needs to whom", async () => {
    expect(await addBook({ ownership: "lent", loan: { to: "Ana", since: "2026-01-10" } })).toMatchObject({
      ownership: "lent",
      loan: { to: "Ana", since: "2026-01-10" },
    });
    await expectInvalidStatus(await postBook({ ownership: "lent" }));
  });
});

describe("changing the reading status", () => {
  it("changes it on a book I have", async () => {
    const book = await addBook();
    const response = await patchBook(book.id, { readingStatus: "reading" });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ readingStatus: "reading", ownership: "owned" });
  });

  it("rejects one on a wanted book, and clearing it on a book I have", async () => {
    const wanted = await addBook({ ownership: "wanted" });
    await expectInvalidStatus(await patchBook(wanted.id, { readingStatus: "reading" }));

    const owned = await addBook();
    await expectInvalidStatus(await patchBook(owned.id, { readingStatus: null }));
    expect(await getBook(owned.id)).toMatchObject({ readingStatus: "pending" });
  });

  it("rejects a status that doesn't exist with 400", async () => {
    const book = await addBook();
    const response = await patchBook(book.id, { readingStatus: "skimmed" });
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("INVALID_INPUT");
  });
});

describe("changing the ownership", () => {
  it("a wanted book that enters my library is pending", async () => {
    const book = await addBook({ ownership: "wanted" });
    expect(await (await patchBook(book.id, { ownership: "owned" })).json()).toMatchObject({
      readingStatus: "pending",
      ownership: "owned",
    });
  });

  it("a book that becomes wanted loses its reading status", async () => {
    const book = await addBook({ readingStatus: "read" });
    expect(await (await patchBook(book.id, { ownership: "wanted" })).json()).toMatchObject({
      readingStatus: null,
      ownership: "wanted",
    });
  });

  it("a read book can be sold and still be read", async () => {
    const book = await addBook({ readingStatus: "read" });
    expect(await (await patchBook(book.id, { ownership: "sold" })).json()).toMatchObject({
      readingStatus: "read",
      ownership: "sold",
      loan: null,
    });
  });
});

describe("lending and returning", () => {
  it("lends a book to someone since today by default", async () => {
    const book = await addBook({ readingStatus: "read" });
    const response = await patchBook(book.id, { ownership: "lent", loan: { to: "  Luis  " } });
    expect(response.status).toBe(200);
    const lent = await response.json();
    expect(lent).toMatchObject({ readingStatus: "read", ownership: "lent", loan: { to: "Luis" } });
    // Tolerates the test straddling midnight.
    expect([todayUtc(), new Date(Date.now() - 60_000).toISOString().slice(0, 10)]).toContain(lent.loan.since);
  });

  it("rejects lending without saying to whom", async () => {
    const book = await addBook();
    await expectInvalidStatus(await patchBook(book.id, { ownership: "lent" }));
    const blankName = await patchBook(book.id, { ownership: "lent", loan: { to: "   " } });
    expect(blankName.status).toBe(400);
    expect(await getBook(book.id)).toMatchObject({ ownership: "owned", loan: null });
  });

  it("rejects a loan date that isn't a date", async () => {
    const book = await addBook();
    const response = await patchBook(book.id, { ownership: "lent", loan: { to: "Luis", since: "yesterday" } });
    expect(response.status).toBe(400);
  });

  it("rejects a loan on a book that isn't lent", async () => {
    const book = await addBook();
    await expectInvalidStatus(await patchBook(book.id, { loan: { to: "Luis" } }));
  });

  it("corrects who has a lent book and since when", async () => {
    const book = await addBook({ ownership: "lent", loan: { to: "Ana", since: "2026-01-10" } });
    expect(await (await patchBook(book.id, { loan: { to: "Ana María" } })).json()).toMatchObject({
      loan: { to: "Ana María", since: "2026-01-10" },
    });
    expect(await (await patchBook(book.id, { loan: { to: "Ana María", since: "2026-01-02" } })).json()).toMatchObject({
      loan: { to: "Ana María", since: "2026-01-02" },
    });
  });

  it("returning a book brings it back to my library and clears the loan", async () => {
    const book = await addBook({ readingStatus: "read", ownership: "lent", loan: { to: "Ana" } });
    const response = await patchBook(book.id, { ownership: "owned" });
    expect(await response.json()).toMatchObject({ readingStatus: "read", ownership: "owned", loan: null });
    expect(await getBook(book.id)).toMatchObject({ ownership: "owned", loan: null });
  });

  it("rejects clearing the loan of a book still lent", async () => {
    const book = await addBook({ ownership: "lent", loan: { to: "Ana" } });
    await expectInvalidStatus(await patchBook(book.id, { loan: null }));
  });

  it("keeps the loan while editing other fields", async () => {
    const book = await addBook({ ownership: "lent", loan: { to: "Ana", since: "2026-01-10" } });
    expect(await (await patchBook(book.id, { title: "Rayuela (ed. crítica)" })).json()).toMatchObject({
      ownership: "lent",
      loan: { to: "Ana", since: "2026-01-10" },
    });
  });
});
