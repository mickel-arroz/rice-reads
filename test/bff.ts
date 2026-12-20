import type { SessionUser } from "@/server/auth/session";
import { buildRuntime, setRuntime, type Runtime, type RuntimeAdapters } from "@/server/runtime";
import { newBookSchema, type Book, type NewBookInput } from "@/shared/books";

import { createTestDb } from "./db";

const baseURL = "http://localhost:3000";

export type TestSession = {
  user: SessionUser;
  /** Request headers carrying the user's session cookie. */
  headers: Headers;
};

export type TestBff = Runtime & {
  /** Signs up a new user with email and password; every call makes a different user by default. */
  signUp: (user?: { name?: string; email?: string; password?: string }) => Promise<TestSession>;
  signOut: (headers: Headers) => Promise<void>;
  /**
   * Adds a book straight through the backend (`Library.addBook`), for a test's
   * setup: "Rayuela" by Julio Cortázar unless `book` says otherwise.
   */
  addBook: (user: { id: string }, book?: Partial<NewBookInput>) => Promise<Book>;
  close: () => Promise<void>;
};

/**
 * Points the BFF at a fresh in-memory Postgres with the real migrations and a
 * real Better Auth, so tests can call route handlers with real `Request`s.
 * Start one per test file (`beforeAll`) and close it in `afterAll`; tests stay
 * independent by each signing up its own users. External adapters default to
 * their fakes (the mock recommendation provider); pass others in `adapters`.
 */
export async function startTestBff(adapters: RuntimeAdapters = {}): Promise<TestBff> {
  const { db, close } = await createTestDb();
  const runtime = buildRuntime(db, { secret: "test-secret-with-at-least-32-characters!", baseURL }, adapters);
  setRuntime(runtime);
  const { auth } = runtime;

  async function signUp({
    name = "Test User",
    email = `user-${crypto.randomUUID()}@example.com`,
    password = "correct-horse-battery",
  } = {}): Promise<TestSession> {
    const response = await auth.api.signUpEmail({
      body: { name, email, password },
      asResponse: true,
    });
    if (!response.ok) throw new Error(`Test sign-up failed: ${response.status}`);
    const { user } = await response.json();
    return {
      user: { id: user.id, name, email },
      headers: new Headers({ cookie: sessionCookie(response) }),
    };
  }

  async function signOut(headers: Headers) {
    await auth.api.signOut({ headers });
  }

  async function addBook({ id }: { id: string }, book: Partial<NewBookInput> = {}) {
    const input = newBookSchema.parse({ title: "Rayuela", author: "Julio Cortázar", ...book });
    const added = await runtime.library.addBook(id, input);
    if (!added.ok) throw new Error(`Test addBook failed: ${added.error}`);
    return added.value;
  }

  return { ...runtime, signUp, signOut, addBook, close };
}

/**
 * A request to the BFF at `path` (e.g. `/api/books`), as the browser sends it:
 * `json` becomes the body (a string is sent as is, to test malformed JSON).
 */
export function jsonRequest(
  method: string,
  path: string,
  { headers, json }: { headers?: HeadersInit; json?: unknown } = {},
): Request {
  const body = json === undefined ? undefined : typeof json === "string" ? json : JSON.stringify(json);
  return new Request(new URL(path, baseURL), { method, headers, body });
}

/** The second argument Next.js passes a route handler, with the route's `params`. */
export function routeContext<Params extends object>(params: Params = {} as Params) {
  return { params: Promise.resolve(params) };
}

/** The `Cookie` header a browser would send after receiving `response`'s cookies. */
export function sessionCookie(response: Response): string {
  return response.headers
    .getSetCookie()
    .map((setCookie) => setCookie.split(";")[0])
    .join("; ");
}
