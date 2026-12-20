// How the backend reports a domain failure: a value with a string code, never
// an exception class. Every Next.js route bundle has its own copy of a class,
// so `instanceof` fails across bundles; a string code survives any boundary.

/** The value of an operation, or why it failed (`E`, a string code). */
export type Outcome<T, E extends string> = { ok: true; value: T } | { ok: false; error: E };

export const success = <T>(value: T) => ({ ok: true, value }) as const;
export const failure = <E extends string>(error: E) => ({ ok: false, error }) as const;
