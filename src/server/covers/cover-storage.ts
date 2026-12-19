import "server-only";

import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

/**
 * Where Portada images live (ADR 0003). Objects are WebP and never change: a
 * new upload always gets a new key, so their URLs can be cached forever.
 */
export type CoverStorage = MemoryCoverStorage | R2CoverStorage;

type CoverStoragePort = {
  put(key: string, webp: Uint8Array): Promise<void>;
  /** Deleting a key that doesn't exist is not an error. */
  delete(key: string): Promise<void>;
  /** The URL the browser loads the image from. */
  urlOf(key: string): string;
};

/** In-process storage for development, tests and E2E; the app serves it at `memoryCoverPath`. */
export type MemoryCoverStorage = CoverStoragePort & {
  kind: "memory";
  read(key: string): Uint8Array<ArrayBuffer> | undefined;
};

/** Cloudflare R2: the browser loads covers straight from the bucket's public URL. */
export type R2CoverStorage = CoverStoragePort & { kind: "r2" };

/** Path under which the app serves in-memory covers (`/api/covers/[...key]`). */
export const memoryCoverPath = "/api/covers/";

/** Cache-Control of every stored Portada. */
export const coverCacheControl = "public, max-age=31536000, immutable";

export function createMemoryCoverStorage(): MemoryCoverStorage {
  const objects = new Map<string, Uint8Array<ArrayBuffer>>();
  return {
    kind: "memory",
    async put(key, webp) {
      // A copy, so later changes to the caller's buffer can't touch it.
      objects.set(key, new Uint8Array(webp));
    },
    async delete(key) {
      objects.delete(key);
    },
    urlOf: (key) => memoryCoverPath + key,
    read: (key) => objects.get(key),
  };
}

export type R2Config = {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  /** The bucket's public URL: its custom domain, or its `r2.dev` URL. */
  publicBaseUrl: string;
};

/** The part of `S3Client` the adapter uses, so tests can record its commands. */
type S3Sender = { send(command: PutObjectCommand | DeleteObjectCommand): Promise<unknown> };

/** Cloudflare R2 through its S3-compatible API. */
export function createR2CoverStorage(config: R2Config, client: S3Sender = r2Client(config)): R2CoverStorage {
  const { bucket } = config;
  const baseUrl = config.publicBaseUrl.replace(/\/+$/, "");
  return {
    kind: "r2",
    async put(key, webp) {
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: webp,
          ContentType: "image/webp",
          CacheControl: coverCacheControl,
        }),
      );
    },
    async delete(key) {
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    },
    urlOf: (key) => `${baseUrl}/${key}`,
  };
}

function r2Client({ accountId, accessKeyId, secretAccessKey }: R2Config): S3Client {
  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
    // R2 doesn't support every checksum the SDK sends by default.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
}

const r2Variables = {
  accountId: "R2_ACCOUNT_ID",
  accessKeyId: "R2_ACCESS_KEY_ID",
  secretAccessKey: "R2_SECRET_ACCESS_KEY",
  bucket: "R2_BUCKET",
  publicBaseUrl: "R2_PUBLIC_BASE_URL",
} as const satisfies Record<keyof R2Config, string>;

/**
 * The storage chosen by `COVER_STORAGE`: `memory` (the default outside Vercel)
 * or `r2`, which needs every `R2_*` variable.
 */
export function coverStorageFromEnv(env: Partial<Record<string, string>>): CoverStorage {
  const kind = env.COVER_STORAGE || (env.VERCEL ? "r2" : "memory");
  if (kind === "memory") {
    if (env.VERCEL) throw new Error("Covers can't live in memory on Vercel: set COVER_STORAGE=r2 and the R2_* variables.");
    return createMemoryCoverStorage();
  }
  if (kind !== "r2") throw new Error(`Unknown COVER_STORAGE "${kind}": use "memory" or "r2".`);
  const entries = Object.entries(r2Variables).map(([field, name]) => [field, env[name]] as const);
  const missing = entries.filter(([, value]) => !value).map(([field]) => r2Variables[field as keyof R2Config]);
  if (missing.length > 0) throw new Error(`COVER_STORAGE=r2 needs ${missing.join(", ")}.`);
  return createR2CoverStorage(Object.fromEntries(entries) as R2Config);
}

/**
 * Deletes an image that nothing points to any more. A failure only leaves an
 * orphan object behind, so it is logged instead of failing the user's request.
 */
export async function deleteCoverQuietly(storage: CoverStorage, key: string): Promise<void> {
  try {
    await storage.delete(key);
  } catch (error) {
    console.warn(`[covers] Could not delete ${key}:`, error);
  }
}
