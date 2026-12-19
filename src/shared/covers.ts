// The Portada contract shared by the backend, the BFF and the cover picker
// (ADR 0003): how big an upload may be and how its format is told from its bytes.

/** Uploads above `maxBytes` are refused (413), under Vercel's ~4.5 MB request cap. */
export const coverLimits = { maxBytes: 4 * 1024 * 1024 } as const;

/** Image formats the server converts to a WebP Portada. */
export type CoverSourceFormat = "jpeg" | "png" | "gif" | "webp" | "avif" | "tiff";

/**
 * What the first bytes of a file say it is: a format the server accepts, `heic`
 * (an iPhone photo, which the browser must convert to JPEG first) or null for
 * anything else. Extensions and MIME types are never trusted.
 */
export function sniffImageFormat(bytes: Uint8Array): CoverSourceFormat | "heic" | null {
  const at = (start: number, end: number) => String.fromCharCode(...bytes.subarray(start, end));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  if (at(0, 8) === "\x89PNG\r\n\x1a\n") return "png";
  if (at(0, 4) === "GIF8") return "gif";
  if (at(0, 4) === "RIFF" && at(8, 12) === "WEBP") return "webp";
  if (at(0, 4) === "II*\0" || at(0, 4) === "MM\0*") return "tiff";
  if (at(4, 8) === "ftyp") {
    // An ISO box: the major brand, then compatible brands, until the box ends.
    // AVIF and HEIC share the generic `mif1` brand, so any AVIF brand wins.
    const boxEnd = Math.min(new DataView(bytes.buffer, bytes.byteOffset).getUint32(0), bytes.length);
    const brands = [at(8, 12)];
    for (let offset = 16; offset + 4 <= boxEnd; offset += 4) brands.push(at(offset, offset + 4));
    if (brands.some((brand) => brand === "avif" || brand === "avis")) return "avif";
    if (brands.some((brand) => /^(heic|heix|hevc|hevx|heim|heis|mif1|msf1)$/.test(brand))) return "heic";
  }
  return null;
}

/** How many leading bytes `sniffImageFormat` needs. */
export const sniffLength = 64;
