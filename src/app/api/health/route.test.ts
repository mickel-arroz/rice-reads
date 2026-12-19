import { describe, expect, it } from "vitest";

import { GET } from "./route";

describe("GET /api/health", () => {
  it("responds 200 with a fresh health report produced by the internal backend", async () => {
    const before = Date.now();

    const response = await GET();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toMatch(/application\/json/);
    const body = await response.json();
    expect(body).toEqual({
      status: "ok",
      service: "rice-reads-server",
      checkedAt: expect.any(String),
    });
    const checkedAt = Date.parse(body.checkedAt);
    expect(checkedAt).toBeGreaterThanOrEqual(before);
    expect(checkedAt).toBeLessThanOrEqual(Date.now());
  });
});
