import "server-only";

import sharp from "sharp";

import { coverLimits, sniffImageFormat } from "@/shared/covers";

/** Every Portada is at most this wide; smaller images keep their size. */
export const coverMaxWidth = 800;
const webpQuality = 80;
/** Refuses decompression bombs: far more pixels than any photo needs. */
const maxInputPixels = 50_000_000;

export type CoverImageResult =
  | { ok: true; webp: Buffer }
  | { ok: false; reason: "too-large" | "not-an-image" };

/**
 * Turns an uploaded image into the stored version of a Portada (ADR 0003): the
 * EXIF orientation applied, every metadata block (EXIF, GPS, ICC, XMP) dropped,
 * resized to `coverMaxWidth` without enlarging, and encoded as WebP. The format
 * is judged by the file's bytes, never its name or MIME type.
 */
export async function toCoverImage(upload: Uint8Array): Promise<CoverImageResult> {
  if (upload.byteLength > coverLimits.maxBytes) return { ok: false, reason: "too-large" };
  const format = sniffImageFormat(upload);
  if (!format || format === "heic") return { ok: false, reason: "not-an-image" };
  try {
    const webp = await sharp(upload, { failOn: "error", limitInputPixels: maxInputPixels })
      .rotate()
      .resize({ width: coverMaxWidth, withoutEnlargement: true })
      .webp({ quality: webpQuality })
      .toBuffer();
    return { ok: true, webp };
  } catch {
    return { ok: false, reason: "not-an-image" };
  }
}
