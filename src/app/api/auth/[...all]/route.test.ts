import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { sessionCookie, startTestBff, type TestBff } from "@test/bff";

import { GET, POST } from "./route";

let bff: TestBff;
beforeAll(async () => {
  bff = await startTestBff();
});
afterAll(() => bff.close());

const origin = "http://localhost:3000";

function postAuth(path: string, body: unknown, headers: HeadersInit = {}) {
  return POST(
    new Request(`${origin}/api/auth/${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", origin, ...headers },
      body: JSON.stringify(body),
    }),
  );
}

/** The user the session cookie signs in, or null (Better Auth's own session endpoint). */
async function sessionUser(cookie: string) {
  const response = await GET(new Request(`${origin}/api/auth/get-session`, { headers: { cookie } }));
  return (await response.json())?.user ?? null;
}

describe("/api/auth (email and password)", () => {
  it("signs a visitor up and leaves them signed in", async () => {
    const response = await postAuth("sign-up/email", {
      name: "Grace",
      email: "grace@example.com",
      password: "s3cret-password",
    });

    expect(response.status).toBe(200);
    expect(await sessionUser(sessionCookie(response))).toMatchObject({ name: "Grace", email: "grace@example.com" });
  });

  it("keeps the session in a persistent cookie, so it survives closing the app", async () => {
    const response = await postAuth("sign-up/email", {
      name: "Persistent",
      email: "persistent@example.com",
      password: "s3cret-password",
    });

    const sessionSetCookie = response.headers
      .getSetCookie()
      .find((setCookie) => setCookie.includes("session_token="));
    expect(sessionSetCookie).toMatch(/Max-Age=\d+/i);
    expect(sessionSetCookie).toMatch(/HttpOnly/i);
  });

  it("signs an existing user in with the right password", async () => {
    await bff.signUp({ name: "Linus", email: "linus@example.com", password: "s3cret-password" });

    const response = await postAuth("sign-in/email", {
      email: "linus@example.com",
      password: "s3cret-password",
    });

    expect(response.status).toBe(200);
    expect(await sessionUser(sessionCookie(response))).toMatchObject({ name: "Linus" });
  });

  it("rejects a wrong password with a stable error code", async () => {
    await bff.signUp({ email: "barbara@example.com", password: "s3cret-password" });

    const response = await postAuth("sign-in/email", {
      email: "barbara@example.com",
      password: "wrong-password",
    });

    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({ code: "INVALID_EMAIL_OR_PASSWORD" });
  });

  it("rejects signing up twice with the same email", async () => {
    await bff.signUp({ email: "margaret@example.com" });

    const response = await postAuth("sign-up/email", {
      name: "Margaret",
      email: "margaret@example.com",
      password: "s3cret-password",
    });

    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({ code: expect.stringMatching(/^USER_ALREADY_EXISTS/) });
  });

  it("ends the session on sign-out", async () => {
    const { headers } = await bff.signUp();

    const response = await postAuth("sign-out", {}, { cookie: headers.get("cookie")! });

    expect(response.status).toBe(200);
    expect(await sessionUser(headers.get("cookie")!)).toBeNull();
  });
});
