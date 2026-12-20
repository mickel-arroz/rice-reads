import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { startTestBff, type TestBff } from "@test/bff";

import { GET as listBooks, POST as addBookRequest } from "../../books/route";
import { GET as listCollections, POST } from "../route";
import { PUT as putBook } from "./books/[bookId]/route";
import { DELETE, PATCH } from "./route";

let bff: TestBff;
beforeAll(async () => {
  bff = await startTestBff();
});
afterAll(() => bff.close());

const url = (id: string) => `http://localhost/api/collections/${id}`;
const context = (id: string) => ({ params: Promise.resolve({ id }) });

async function createCollection(headers: Headers, name: string) {
  const response = await POST(
    new Request("http://localhost/api/collections", { method: "POST", headers, body: JSON.stringify({ name }) }),
  );
  return response.json();
}

function rename(headers: Headers, id: string, body: unknown) {
  return PATCH(new Request(url(id), { method: "PATCH", headers, body: JSON.stringify(body) }), context(id));
}

function remove(headers: Headers, id: string) {
  return DELETE(new Request(url(id), { method: "DELETE", headers }), context(id));
}

async function namesOf(headers: Headers) {
  const { collections } = await (await listCollections(new Request("http://localhost/api/collections", { headers }))).json();
  return collections.map((collection: { name: string }) => collection.name);
}

describe("PATCH /api/collections/:id", () => {
  it("renames a collection", async () => {
    const { headers } = await bff.signUp();
    const collection = await createCollection(headers, "Verano");

    const response = await rename(headers, collection.id, { name: "Verano 2026" });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ id: collection.id, name: "Verano 2026", bookCount: 0 });
    expect(await namesOf(headers)).toEqual(["Verano 2026"]);
  });

  it("allows changing only the case of its own name", async () => {
    const { headers } = await bff.signUp();
    const collection = await createCollection(headers, "verano");

    expect((await rename(headers, collection.id, { name: "Verano" })).status).toBe(200);
  });

  it("rejects the name of another of the user's collections with 409", async () => {
    const { headers } = await bff.signUp();
    await createCollection(headers, "Clásicos");
    const collection = await createCollection(headers, "Verano");

    const response = await rename(headers, collection.id, { name: "clásicos" });

    expect(response.status).toBe(409);
    expect((await response.json()).error.code).toBe("COLLECTION_NAME_TAKEN");
  });

  it("rejects an invalid name with 400", async () => {
    const { headers } = await bff.signUp();
    const collection = await createCollection(headers, "Verano");

    expect((await rename(headers, collection.id, { name: "" })).status).toBe(400);
  });

  it("responds 404 for another user's collection or an unknown id", async () => {
    const alice = await bff.signUp();
    const bob = await bff.signUp();
    const collection = await createCollection(alice.headers, "De Alice");

    expect((await rename(bob.headers, collection.id, { name: "Mía" })).status).toBe(404);
    expect((await rename(bob.headers, "not-a-uuid", { name: "Mía" })).status).toBe(404);
    expect(await namesOf(alice.headers)).toEqual(["De Alice"]);
  });

  it("responds 401 without a session", async () => {
    expect((await rename(new Headers(), crypto.randomUUID(), { name: "X" })).status).toBe(401);
  });
});

describe("DELETE /api/collections/:id", () => {
  it("deletes the collection but keeps its books in the library", async () => {
    const { headers } = await bff.signUp();
    const collection = await createCollection(headers, "Verano");
    const book = await (
      await addBookRequest(
        new Request("http://localhost/api/books", {
          method: "POST",
          headers,
          body: JSON.stringify({ title: "Rayuela", author: "Cortázar" }),
        }),
      )
    ).json();
    await putBook(new Request(`${url(collection.id)}/books/${book.id}`, { method: "PUT", headers }), {
      params: Promise.resolve({ id: collection.id, bookId: book.id }),
    });

    const response = await remove(headers, collection.id);

    expect(response.status).toBe(204);
    expect(await namesOf(headers)).toEqual([]);
    const { books } = await (await listBooks(new Request("http://localhost/api/books", { headers }))).json();
    expect(books.map((b: { id: string }) => b.id)).toEqual([book.id]);
  });

  it("responds 404 for another user's collection, and keeps it", async () => {
    const alice = await bff.signUp();
    const bob = await bff.signUp();
    const collection = await createCollection(alice.headers, "De Alice");

    expect((await remove(bob.headers, collection.id)).status).toBe(404);
    expect(await namesOf(alice.headers)).toEqual(["De Alice"]);
  });

  it("responds 401 without a session", async () => {
    expect((await remove(new Headers(), crypto.randomUUID())).status).toBe(401);
  });
});
