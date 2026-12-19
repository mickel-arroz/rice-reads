import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { startTestBff, type TestBff } from "@test/bff";

import { GET } from "./route";

let bff: TestBff;
beforeAll(async () => {
  bff = await startTestBff();
});
afterAll(() => bff.close());

describe("GET /api/me", () => {
  it("responds 401 with the uniform error body when there is no session", async () => {
    const response = await GET(
      new Request("http://localhost/api/me", { headers: { "accept-language": "es-ES" } }),
    );

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      error: { code: "UNAUTHORIZED", message: "Inicia sesión para continuar." },
    });
  });

  it("translates the error message to the request's language", async () => {
    const response = await GET(
      new Request("http://localhost/api/me", { headers: { cookie: "NEXT_LOCALE=en" } }),
    );

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      error: { code: "UNAUTHORIZED", message: "Log in to continue." },
    });
  });

  it("responds 401 when the session cookie is not a valid session", async () => {
    const response = await GET(
      new Request("http://localhost/api/me", {
        headers: { cookie: "better-auth.session_token=forged.value" },
      }),
    );

    expect(response.status).toBe(401);
  });

  it("returns the signed-in user", async () => {
    const { user, headers } = await bff.signUp({ name: "Ada", email: "ada@example.com" });

    const response = await GET(new Request("http://localhost/api/me", { headers }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: user.id, name: "Ada", email: "ada@example.com" });
  });

  it("stops answering for a user once they sign out", async () => {
    const { headers } = await bff.signUp();
    await bff.signOut(headers);

    const response = await GET(new Request("http://localhost/api/me", { headers }));

    expect(response.status).toBe(401);
  });
});
