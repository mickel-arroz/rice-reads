import { coverLimits, sniffImageFormat, sniffLength } from "@/shared/covers";

export type CoverFileProblem = "not-an-image" | "too-large" | "conversion-failed";

export type PreparedCoverFile = { ok: true; file: File } | { ok: false; problem: CoverFileProblem };

/** Converts a HEIC image to a JPEG blob. */
export type HeicToJpeg = (heic: Blob) => Promise<Blob>;

/**
 * Gets a picked file ready to upload as a Portada, so the browser warns before
 * sending what the server would refuse: an iPhone HEIC photo becomes a JPEG
 * (the server can't read HEIC, ADR 0003), and a file that isn't an image (by
 * its bytes) or weighs over 4 MB once converted is a problem to show.
 */
export async function prepareCoverFile(
  file: File,
  heicToJpeg: HeicToJpeg = convertHeicToJpeg,
): Promise<PreparedCoverFile> {
  const format = sniffImageFormat(new Uint8Array(await file.slice(0, sniffLength).arrayBuffer()));
  if (!format) return { ok: false, problem: "not-an-image" };

  let upload = file;
  if (format === "heic") {
    try {
      const jpeg = await heicToJpeg(file);
      upload = new File([jpeg], file.name.replace(/\.[^.]*$/, "") + ".jpg", { type: "image/jpeg" });
    } catch {
      return { ok: false, problem: "conversion-failed" };
    }
  }
  if (upload.size > coverLimits.maxBytes) return { ok: false, problem: "too-large" };
  return { ok: true, file: upload };
}

/** Loads the HEIC decoder (a few MB of WebAssembly) only when a HEIC photo is picked. */
async function convertHeicToJpeg(heic: Blob): Promise<Blob> {
  const { heicTo } = await import("heic-to");
  return heicTo({ blob: heic, type: "image/jpeg", quality: 0.9 });
}
