import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { coverLimits } from "@/shared/covers";

import { toCoverImage } from "./cover-image";

const solid = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: "#0891b2" } });

describe("toCoverImage", () => {
  it("turns a large JPEG into a WebP of the normalized width, keeping its aspect ratio", async () => {
    const input = await solid(1500, 2250).jpeg().toBuffer();

    const result = await toCoverImage(input);

    expect(result.ok).toBe(true);
    const output = await sharp(result.ok ? result.value : Buffer.alloc(0)).metadata();
    expect(output).toMatchObject({ format: "webp", width: 800, height: 1200 });
  });

  it("never enlarges a small image", async () => {
    const result = await toCoverImage(await solid(300, 450).png().toBuffer());

    expect(result.ok && (await sharp(result.value).metadata())).toMatchObject({ width: 300, height: 450 });
  });

  it("applies the EXIF orientation and strips every metadata block", async () => {
    // Stored landscape, tagged "rotate 90° clockwise": the photo is portrait.
    const input = await solid(600, 400)
      .jpeg()
      .withMetadata({ orientation: 6 })
      .withExif({ IFD0: { Artist: "Lectora", Copyright: "GPS somewhere" } })
      .toBuffer();

    const result = await toCoverImage(input);

    const output = await sharp(result.ok ? result.value : Buffer.alloc(0)).metadata();
    expect(output).toMatchObject({ width: 400, height: 600 });
    expect(output.exif).toBeUndefined();
    expect(output.icc).toBeUndefined();
    expect(output.xmp).toBeUndefined();
    expect(output.orientation).toBeUndefined();
  });

  it.each([
    ["plain text", Buffer.from("definitely not an image")],
    ["an SVG", Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>')],
    ["a truncated JPEG", Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10])],
  ])("rejects %s as not an image", async (_case, input) => {
    expect(await toCoverImage(input)).toEqual({ ok: false, error: "not-an-image" });
  });

  it("rejects a file over the size limit before decoding it", async () => {
    const input = Buffer.alloc(coverLimits.maxBytes + 1);

    expect(await toCoverImage(input)).toEqual({ ok: false, error: "too-large" });
  });
});
