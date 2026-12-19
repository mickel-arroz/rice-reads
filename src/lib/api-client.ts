import type { ApiErrorBody } from "@/app/api/_lib/errors";

/** A failed BFF call: its HTTP status and the BFF's error `code` (if it sent one). */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ApiErrorBody["error"]["code"] | undefined,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * Calls the BFF from the browser: sends `json` as the body, resolves with the
 * parsed response (undefined for 204) and throws `ApiError` on any non-2xx.
 */
export async function apiFetch<T>(
  path: string,
  { json, ...init }: RequestInit & { json?: unknown } = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  if (json !== undefined) headers.set("content-type", "application/json");
  const response = await fetch(path, {
    ...init,
    headers,
    body: json === undefined ? init.body : JSON.stringify(json),
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new ApiError(response.status, body?.error.code, body?.error.message ?? response.statusText);
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}

/** Whether `error` is the BFF saying the resource doesn't exist (or isn't the user's). */
export function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}
