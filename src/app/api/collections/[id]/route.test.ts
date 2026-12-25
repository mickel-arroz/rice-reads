import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { Collection } from "@/shared/collections";
import { jsonRequest, routeContext, startTestBff, type TestBff } from "@test/bff";

import { GET as listBooks } from "../../books/route";
import { GET as listCollections } from "../route";
import { DELETE, PATCH } from "./route";

let bff: TestBff;
beforeAll(async () => {
  bff = await startTestBff();
});
afterAll(() => bff.close());

const path = (id: string) => `/api/collections/${id}`;

/** A collection of `user`, made through the backend. */
async function createCollection(user: { id: string }, name: string): Promise<Collection> {
  const created = await bff.collections.createCollection(user.id, { name });
  if (!created.ok) throw new Error(created.error);
  return created.value;
}

const rename = (headers: Headers, id: string, json: unknown) =>
  PATCH(jsonRequest("PATCH", path(id), { headers, json }), routeContext({ id }));

const remove = (headers: Headers, id: string) =>
  DELETE(jsonRequest("DELETE", path(id), { headers }), routeContext({ id }));

async function namesOf(headers: Headers) {
  const response = await listCollections(jsonRequest("GET", "/api/collections", { headers }), routeContext());
  const { collections } = await response.json();
  return collections.map((collection: { name: string }) => collection.name);
}

describe("PATCH /api/collections/:id", () => {
  it("renames a collection", async () => {
    const { user, headers } = await bff.signUp();
    const collection = await createCollection(user, "Verano");

    const response = await rename(headers, collection.id, { name: "Verano 2026" });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ id: collection.id, name: "Verano 2026", bookCount: 0 });
    expect(await namesOf(headers)).toEqual(["Verano 2026"]);
  });

  it("allows changing only the case of its own name", async () => {
    const { user, headers } = await bff.signUp();
    const collection = await createCollection(user, "verano");

    expect((await rename(headers, collection.id, { name: "Verano" })).status).toBe(200);
  });

  it("rejects the name of another of the user's collections with 409", async () => {
    const { user, headers } = await bff.signUp();
    await createCollection(user, "Clásicos");
    const collection = await createCollection(user, "Verano");

    const response = await rename(headers, collection.id, { name: "clásicos" });

    expect(response.status).toBe(409);
    expect((await response.json()).error.code).toBe("COLLECTION_NAME_TAKEN");
  });

  it("rejects an invalid name with 400", async () => {
    const { user, headers } = await bff.signUp();
    const collection = await createCollection(user, "Verano");

    expect((await rename(headers, collection.id, { name: "" })).status).toBe(400);
  });

  it("responds 404 for another user's collection or an unknown id", async () => {
    const alice = await bff.signUp();
    const bob = await bff.signUp();
    const collection = await createCollection(alice.user, "De Alice");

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
    const { user, headers } = await bff.signUp();
    const collection = await createCollection(user, "Verano");
    const book = await bff.addBook(user);
    await bff.collections.addBook(user.id, collection.id, book.id);

    const response = await remove(headers, collection.id);

    expect(response.status).toBe(204);
    expect(await namesOf(headers)).toEqual([]);
    const { books } = await (await listBooks(jsonRequest("GET", "/api/books", { headers }), routeContext())).json();
    expect(books.map((b: { id: string }) => b.id)).toEqual([book.id]);
  });

  it("responds 404 for another user's collection, and keeps it", async () => {
    const alice = await bff.signUp();
    const bob = await bff.signUp();
    const collection = await createCollection(alice.user, "De Alice");

    expect((await remove(bob.headers, collection.id)).status).toBe(404);
    expect(await namesOf(alice.headers)).toEqual(["De Alice"]);
  });

  it("responds 401 without a session", async () => {
    expect((await remove(new Headers(), crypto.randomUUID())).status).toBe(401);
  });
});
