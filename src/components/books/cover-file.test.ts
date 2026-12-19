import { describe, expect, it, vi } from "vitest";

import { coverLimits } from "@/shared/covers";

import { prepareCoverFile } from "./cover-file";

const pngBytes = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d];
/** The first bytes of an iPhone photo: an ISO box `ftyp` with the `heic` brand. */
const heicBytes = [0, 0, 0, 0x18, ...Array.from("ftypheic", (c) => c.charCodeAt(0))];
const jpegBytes = [0xff, 0xd8, 0xff, 0xe0];

const file = (bytes: number[], name: string, type = "", padTo = 0) =>
  new File([new Uint8Array(bytes), new Uint8Array(Math.max(0, padTo - bytes.length))], name, { type });

describe("prepareCoverFile", () => {
  it("passes a common image through untouched", async () => {
    const png = file(pngBytes, "cover.png", "image/png");
    const toJpeg = vi.fn();

    expect(await prepareCoverFile(png, toJpeg)).toEqual({ ok: true, file: png });
    expect(toJpeg).not.toHaveBeenCalled();
  });

  it("converts an iPhone HEIC photo to JPEG, whatever its name says", async () => {
    const toJpeg = vi.fn(async () => new Blob([new Uint8Array(jpegBytes)], { type: "image/jpeg" }));

    const result = await prepareCoverFile(file(heicBytes, "IMG_0001.HEIC"), toJpeg);

    expect(result.ok && result.file).toMatchObject({ name: "IMG_0001.jpg", type: "image/jpeg" });
    expect(toJpeg).toHaveBeenCalledOnce();
  });

  it("warns about a file that isn't an image, even with an image name and type", async () => {
    const fake = file([...Array.from("hello", (c) => c.charCodeAt(0))], "photo.jpg", "image/jpeg");

    expect(await prepareCoverFile(fake, vi.fn())).toEqual({ ok: false, problem: "not-an-image" });
  });

  it("warns about a file over 4 MB", async () => {
    const big = file(pngBytes, "big.png", "image/png", coverLimits.maxBytes + 1);

    expect(await prepareCoverFile(big, vi.fn())).toEqual({ ok: false, problem: "too-large" });
  });

  it("checks the size after converting, since JPEG can be bigger than HEIC", async () => {
    const toJpeg = async () => new Blob([new Uint8Array(coverLimits.maxBytes + 1)], { type: "image/jpeg" });

    expect(await prepareCoverFile(file(heicBytes, "IMG_0002.heic"), toJpeg)).toEqual({
      ok: false,
      problem: "too-large",
    });
  });

  it("reports a HEIC photo it can't convert", async () => {
    const toJpeg = async () => {
      throw new Error("decoder failed");
    };

    expect(await prepareCoverFile(file(heicBytes, "IMG_0003.heic"), toJpeg)).toEqual({
      ok: false,
      problem: "conversion-failed",
    });
  });
});
