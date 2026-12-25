import { describe, expect, it } from "vitest";

import { authErrorKey } from "./auth-error";

describe("authErrorKey", () => {
  it.each([
    [{ status: 401, code: "INVALID_EMAIL_OR_PASSWORD" }, "invalidCredentials"],
    [{ status: 422, code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL" }, "emailTaken"],
    [{ status: 400, code: "PASSWORD_TOO_SHORT" }, "passwordTooShort"],
    [{ status: 429 }, "tooManyAttempts"],
    [{ status: 500, code: "SOMETHING_NEW" }, "generic"],
    [{ status: 502 }, "generic"],
  ])("maps %o to %s", (error, key) => {
    expect(authErrorKey(error)).toBe(key);
  });
});
