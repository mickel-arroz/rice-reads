import type { z } from "zod";

import { apiError } from "./errors";

export type JsonBody<T> = { ok: true; data: T } | { ok: false; response: Response };

/**
 * The request's JSON body validated with `schema`, or a ready 400
 * `INVALID_INPUT` response when it isn't JSON or doesn't match.
 */
export async function readJsonBody<Schema extends z.ZodType>(
  request: Request,
  schema: Schema,
): Promise<JsonBody<z.output<Schema>>> {
  const body: unknown = await request.json().catch(() => undefined);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return { ok: false, response: apiError(request, "INVALID_INPUT") };
  return { ok: true, data: parsed.data };
}
