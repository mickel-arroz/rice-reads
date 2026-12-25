"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";

import { prepareCoverFile, type CoverFileProblem } from "./cover-file";

/** A picked image, ready to upload, with an object URL to preview it. */
export type CoverPreview = { file: File; url: string };

/**
 * Picking a Portada from the gallery or the camera: the file is checked (and
 * a HEIC photo converted) in the browser, then kept as a preview until it is
 * saved or dropped. Render `inputs` once; `openGallery`/`openCamera` open them.
 */
export function useCoverPicker() {
  const [preview, setPreview] = useState<CoverPreview | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [problem, setProblem] = useState<CoverFileProblem | null>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);

  // Frees each preview's object URL once it is replaced or the picker unmounts.
  useEffect(() => (preview ? () => URL.revokeObjectURL(preview.url) : undefined), [preview]);

  async function pick(event: ChangeEvent<HTMLInputElement>) {
    const picked = event.target.files?.[0];
    event.target.value = ""; // Picking the same file again must fire `change` again.
    if (!picked) return;
    setProblem(null);
    setPreparing(true);
    const prepared = await prepareCoverFile(picked);
    setPreparing(false);
    if (!prepared.ok) return setProblem(prepared.error);
    setPreview({ file: prepared.value, url: URL.createObjectURL(prepared.value) });
  }

  return {
    preview,
    preparing,
    problem,
    /** Drops the preview (and any problem), back to the current cover. */
    clear: () => {
      setPreview(null);
      setProblem(null);
    },
    openGallery: () => galleryInput.current?.click(),
    openCamera: () => cameraInput.current?.click(),
    inputs: (
      <>
        <input ref={galleryInput} type="file" accept="image/*,.heic,.heif" hidden onChange={pick} />
        <input ref={cameraInput} type="file" accept="image/*" capture="environment" hidden onChange={pick} />
      </>
    ),
  };
}
