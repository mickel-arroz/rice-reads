import "server-only";

/**
 * How long a question to the AI counts as in progress. The provider gives up
 * after 20 s, so an older one was cut short and may be asked again.
 */
const askTimeoutMs = 60_000;

/** Questions asked before this instant are over, whatever became of them. */
export function staleBefore(): Date {
  return new Date(Date.now() - askTimeoutMs);
}

/** Whether a question asked at `askedAt` may still be answered. */
export function isBeingAsked(askedAt: Date | null): boolean {
  return askedAt !== null && askedAt >= staleBefore();
}
