import type messages from "@/i18n/messages/es.json";

/** A translated auth error: a key under `Auth.errors` in the catalogs. */
export type AuthErrorKey = keyof (typeof messages)["Auth"]["errors"];

const keyByCode: Partial<Record<string, AuthErrorKey>> = {
  INVALID_EMAIL_OR_PASSWORD: "invalidCredentials",
  USER_ALREADY_EXISTS: "emailTaken",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "emailTaken",
  INVALID_EMAIL: "invalidEmail",
  PASSWORD_TOO_SHORT: "passwordTooShort",
  PASSWORD_TOO_LONG: "passwordTooLong",
};

/**
 * Maps a Better Auth client error to its translated message, so the raw
 * English messages are never shown. Rate limiting (429) carries no code.
 */
export function authErrorKey(error: { status: number; code?: string }): AuthErrorKey {
  if (error.status === 429) return "tooManyAttempts";
  return keyByCode[error.code ?? ""] ?? "generic";
}
