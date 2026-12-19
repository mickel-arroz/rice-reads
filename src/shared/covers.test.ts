import { describe, expect, it } from "vitest";

import { sniffImageFormat } from "./covers";

/** The start of an ISO media file: an `ftyp` box with these brands. */
function ftyp(major: string, ...compatible: string[]) {
  const brands = [major, "\0\0\0\0", ...compatible].join("");
  const size = 8 + brands.length;
  return new Uint8Array([0, 0, 0, size, ...Array.from(`ftyp${brands}`, (c) => c.charCodeAt(0)), 0, 0, 0, 9]);
}

describe("sniffImageFormat", () => {
  it.each([
    ["an iPhone photo", ftyp("heic", "mif1", "heic"), "heic"],
    ["a HEIF image with only the generic brand", ftyp("mif1", "mif1", "heic"), "heic"],
    ["an AVIF image", ftyp("avif", "avif", "mif1"), "avif"],
    ["an AVIF image whose major brand is generic", ftyp("mif1", "mif1", "avif"), "avif"],
    ["an MP4 video", ftyp("isom", "isom", "mp41"), null],
  ])("tells %s apart", (_case, bytes, format) => {
    expect(sniffImageFormat(bytes)).toBe(format);
  });

  it("knows nothing about a file too short to tell", () => {
    expect(sniffImageFormat(new Uint8Array([0xff]))).toBeNull();
  });
});
