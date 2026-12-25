import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { jsonRequest, routeContext, startTestBff, type TestBff } from "@test/bff";

import { GET, POST } from "./route";

let bff: TestBff;
beforeAll(async () => {
  bff = await startTestBff();
});
afterAll(() => bff.close());

const createCollection = (headers: Headers, json: unknown) =>
  POST(jsonRequest("POST", "/api/collections", { headers, json }), routeContext());

async function listCollections(headers: Headers) {
  const response = await GET(jsonRequest("GET", "/api/collections", { headers }), routeContext());
  expect(response.status).toBe(200);
  return (await response.json()).collections;
}

describe("POST /api/collections", () => {
  it("creates an empty collection with a trimmed name", async () => {
    const { headers } = await bff.signUp();

    const response = await createCollection(headers, { name: "  Favoritos  " });

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({
      id: expect.any(String),
      name: "Favoritos",
      bookCount: 0,
      bookIds: [],
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    });
  });

  it("rejects a blank or too long name with 400", async () => {
    const { headers } = await bff.signUp();

    expect((await createCollection(headers, { name: "   " })).status).toBe(400);
    expect((await createCollection(headers, { name: "x".repeat(81) })).status).toBe(400);
    expect((await createCollection(headers, {})).status).toBe(400);
  });

  it("rejects a name the user already uses, ignoring case, with 409", async () => {
    const { headers } = await bff.signUp();
    await createCollection(headers, { name: "Favoritos" });

    const response = await createCollection(headers, { name: "FAVORITOS" });

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      error: { code: "COLLECTION_NAME_TAKEN", message: expect.any(String) },
    });
  });

  it("lets two users use the same name", async () => {
    const alice = await bff.signUp();
    const bob = await bff.signUp();
    await createCollection(alice.headers, { name: "Favoritos" });

    expect((await createCollection(bob.headers, { name: "Favoritos" })).status).toBe(201);
  });

  it("responds 401 without a session", async () => {
    expect((await createCollection(new Headers(), { name: "Favoritos" })).status).toBe(401);
  });
});

describe("GET /api/collections", () => {
  it("lists only the user's collections, by name", async () => {
    const alice = await bff.signUp();
    const bob = await bff.signUp();
    await bff.collections.createCollection(alice.user.id, { name: "Verano" });
    await bff.collections.createCollection(alice.user.id, { name: "clásicos" });
    await bff.collections.createCollection(bob.user.id, { name: "De Bob" });

    const collections = await listCollections(alice.headers);

    expect(collections.map((collection: { name: string }) => collection.name)).toEqual(["clásicos", "Verano"]);
  });

  it("responds 401 without a session", async () => {
    expect((await GET(jsonRequest("GET", "/api/collections"), routeContext())).status).toBe(401);
  });
});
