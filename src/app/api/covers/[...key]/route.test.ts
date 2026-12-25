import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { buildRuntime, setRuntime } from "@/server/runtime";
import { createR2CoverStorage, type MemoryCoverStorage } from "@/server/covers/cover-storage";
import { startTestBff, type TestBff } from "@test/bff";

import { GET } from "./route";

let bff: TestBff;
beforeAll(async () => {
  bff = await startTestBff();
});
afterAll(() => bff.close());

const getCover = (path: string) =>
  GET(new Request(`http://localhost/api/covers/${path}`), {
    params: Promise.resolve({ key: path.split("/") }),
  });

describe("GET /api/covers/:key (in-memory covers)", () => {
  it("serves a stored image as cacheable WebP", async () => {
    const bytes = new Uint8Array([82, 73, 70, 70, 0, 0, 0, 0, 87, 69, 66, 80]);
    const storage = bff.coverStorage as MemoryCoverStorage;
    await storage.put("book-1/abc.webp", bytes);

    const response = await getCover("book-1/abc.webp");

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/webp");
    expect(response.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(bytes);
  });

  it("answers 404 for an image that isn't stored", async () => {
    expect((await getCover("book-1/missing.webp")).status).toBe(404);
  });

  it("answers 404 when covers live in R2, which serves them itself", async () => {
    const r2 = createR2CoverStorage(
      { accountId: "a", accessKeyId: "b", secretAccessKey: "c", bucket: "d", publicBaseUrl: "https://e" },
      { send: async () => undefined },
    );
    setRuntime(buildRuntime(bff.db, {}, { coverStorage: r2 }));

    expect((await getCover("book-1/abc.webp")).status).toBe(404);
  });
});
