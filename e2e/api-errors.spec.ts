import { expect, test, type APIRequestContext } from "@playwright/test";

// The BFF's domain errors, against the real server. In a production build
// every route handler is its own bundle and the backend's runtime is shared
// on globalThis, built by whichever route ran first: a failure the backend
// signals with a class caught by `instanceof` in another bundle would turn
// into a 500 here, which integration tests (one module graph) can't see.
// So other routes run first, and then each failure must keep its code.

test.use({ locale: "es-ES" });

/** Signs up a new reader with the API only; `request` keeps the session cookie. */
async function signUp(request: APIRequestContext, baseURL: string) {
  const octet = () => Math.floor(Math.random() * 254) + 1;
  const response = await request.post("/api/auth/sign-up/email", {
    // Better Auth checks the origin, and rate-limits sign-up per client IP.
    headers: { origin: baseURL, "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` },
    data: { name: "Lectora", email: `reader-${crypto.randomUUID()}@example.com`, password: "s3cret-password" },
  });
  expect(response.status()).toBe(200);
}

async function expectError(response: Awaited<ReturnType<APIRequestContext["get"]>>, status: number, code: string) {
  expect(response.status()).toBe(status);
  expect(await response.json()).toEqual({ error: { code, message: expect.any(String) } });
}

test("domain failures keep their status and code after other routes ran", async ({ request, baseURL }) => {
  await signUp(request, baseURL!);

  // Other route bundles first, so one of them builds the shared runtime.
  expect((await request.get("/api/books")).status()).toBe(200);
  expect((await request.get("/api/collections")).status()).toBe(200);
  expect((await request.get("/api/books/authors")).status()).toBe(200);
  expect((await request.get("/api/books?ownership=lent&sort=lent")).status()).toBe(200);

  // A wanted book has no reading status; a lent one needs to whom.
  await expectError(
    await request.post("/api/books", { data: { title: "Rayuela", author: "Cortázar", ownership: "wanted", readingStatus: "read" } }),
    400,
    "INVALID_STATUS",
  );
  const added = await request.post("/api/books", { data: { title: "Rayuela", author: "Cortázar" } });
  expect(added.status()).toBe(201);
  const { id } = await added.json();
  await expectError(await request.patch(`/api/books/${id}`, { data: { ownership: "lent" } }), 400, "INVALID_STATUS");

  // Nothing read yet: nothing to recommend from.
  await expectError(await request.post("/api/recommendations"), 409, "NO_READING_HISTORY");

  // The same collection name twice.
  expect((await request.post("/api/collections", { data: { name: "Verano" } })).status()).toBe(201);
  await expectError(await request.post("/api/collections", { data: { name: "verano" } }), 409, "COLLECTION_NAME_TAKEN");

  // A book that isn't there.
  await expectError(await request.get(`/api/books/${crypto.randomUUID()}`), 404, "NOT_FOUND");
});
