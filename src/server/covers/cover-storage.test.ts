import { DeleteObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { describe, expect, it } from "vitest";

import {
  coverStorageFromEnv,
  createBlobCoverStorage,
  createMemoryCoverStorage,
  createR2CoverStorage,
} from "./cover-storage";

const webp = Buffer.from("RIFF....WEBPVP8 ");

describe("in-memory cover storage", () => {
  it("keeps, serves and deletes objects under an app URL", async () => {
    const storage = createMemoryCoverStorage();

    await storage.put("b/1.webp", webp);

    expect(storage.urlOf("b/1.webp")).toBe("/api/covers/b/1.webp");
    expect(storage.read("b/1.webp")).toEqual(new Uint8Array(webp));
    await storage.delete("b/1.webp");
    expect(storage.read("b/1.webp")).toBeUndefined();
    await expect(storage.delete("b/1.webp")).resolves.toBeUndefined();
  });
});

describe("R2 cover storage", () => {
  const config = {
    accountId: "acc",
    accessKeyId: "id",
    secretAccessKey: "secret",
    bucket: "rice-reads-covers",
    publicBaseUrl: "https://covers.example.com/",
  };

  it("uploads immutable WebP objects, deletes them and links to the public bucket URL", async () => {
    const sent: unknown[] = [];
    const storage = createR2CoverStorage(config, { send: async (command) => void sent.push(command) });

    await storage.put("b/1.webp", webp);
    await storage.delete("b/1.webp");

    expect(sent[0]).toBeInstanceOf(PutObjectCommand);
    expect((sent[0] as PutObjectCommand).input).toEqual({
      Bucket: "rice-reads-covers",
      Key: "b/1.webp",
      Body: webp,
      ContentType: "image/webp",
      CacheControl: "public, max-age=31536000, immutable",
    });
    expect(sent[1]).toBeInstanceOf(DeleteObjectCommand);
    expect((sent[1] as DeleteObjectCommand).input).toEqual({ Bucket: "rice-reads-covers", Key: "b/1.webp" });
    expect(storage.urlOf("b/1.webp")).toBe("https://covers.example.com/b/1.webp");
  });
});

describe("Vercel Blob cover storage", () => {
  // A read-write token is `vercel_blob_rw_<storeId>_<secret>`.
  const token = "vercel_blob_rw_AbCd1234EfGh5678_s3cr3t";

  it("uploads public immutable WebP blobs under their key, deletes them and links to the store's public URL", async () => {
    const calls: unknown[][] = [];
    const storage = createBlobCoverStorage(
      { token },
      {
        put: async (...args) => void calls.push(["put", ...args]),
        del: async (...args) => void calls.push(["del", ...args]),
      },
    );

    await storage.put("b/1.webp", webp);
    await storage.delete("b/1.webp");

    expect(calls).toEqual([
      [
        "put",
        "b/1.webp",
        webp,
        {
          access: "public",
          contentType: "image/webp",
          cacheControlMaxAge: 31536000,
          addRandomSuffix: false,
          token,
        },
      ],
      ["del", "b/1.webp", { token }],
    ]);
    expect(storage.kind).toBe("blob");
    expect(storage.urlOf("b/1.webp")).toBe("https://abcd1234efgh5678.public.blob.vercel-storage.com/b/1.webp");
  });

  it("rejects a token it can't read the store from", () => {
    expect(() => createBlobCoverStorage({ token: "not-a-token" })).toThrow(/BLOB_READ_WRITE_TOKEN/);
  });
});

describe("coverStorageFromEnv", () => {
  it("defaults to memory outside Vercel", () => {
    expect(coverStorageFromEnv({}).kind).toBe("memory");
    expect(coverStorageFromEnv({ COVER_STORAGE: "memory" }).kind).toBe("memory");
  });

  it("uses Vercel Blob when configured, and by default on Vercel", () => {
    const token = "vercel_blob_rw_store123_secret";

    expect(coverStorageFromEnv({ COVER_STORAGE: "blob", BLOB_READ_WRITE_TOKEN: token }).kind).toBe("blob");
    const onVercel = coverStorageFromEnv({ VERCEL: "1", BLOB_READ_WRITE_TOKEN: token });
    expect(onVercel.kind).toBe("blob");
    expect(onVercel.urlOf("b/x.webp")).toBe("https://store123.public.blob.vercel-storage.com/b/x.webp");
  });

  it("fails without the Blob token instead of losing covers", () => {
    expect(() => coverStorageFromEnv({ COVER_STORAGE: "blob" })).toThrow(/COVER_STORAGE=blob needs BLOB_READ_WRITE_TOKEN/);
    expect(() => coverStorageFromEnv({ VERCEL: "1" })).toThrow(/BLOB_READ_WRITE_TOKEN/);
  });

  it("uses R2 when configured", () => {
    const storage = coverStorageFromEnv({
      COVER_STORAGE: "r2",
      R2_ACCOUNT_ID: "acc",
      R2_ACCESS_KEY_ID: "id",
      R2_SECRET_ACCESS_KEY: "secret",
      R2_BUCKET: "bucket",
      R2_PUBLIC_BASE_URL: "https://covers.example.com",
    });

    expect(storage.kind).toBe("r2");
    expect(storage.urlOf("b/x.webp")).toBe("https://covers.example.com/b/x.webp");
  });

  it("names the missing R2 variables", () => {
    expect(() => coverStorageFromEnv({ COVER_STORAGE: "r2", R2_BUCKET: "bucket" })).toThrow(
      /R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_PUBLIC_BASE_URL/,
    );
  });

  it("refuses in-memory covers on Vercel, where they would vanish", () => {
    expect(() => coverStorageFromEnv({ VERCEL: "1", COVER_STORAGE: "memory" })).toThrow(/COVER_STORAGE=blob/);
  });

  it("rejects an unknown storage", () => {
    expect(() => coverStorageFromEnv({ COVER_STORAGE: "disk" })).toThrow(/COVER_STORAGE/);
  });
});
