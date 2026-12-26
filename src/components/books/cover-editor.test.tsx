import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { makeQueryClient } from "@/components/query/query-client";
import type { Book } from "@/shared/books";
import { renderWithIntl } from "@test/render-with-intl";

import { CoverEditor } from "./cover-editor";

const book: Book = {
  id: "8f0c2a4e-8f8d-4a43-9c55-1b1a3f4f7e10",
  title: "Rayuela",
  author: "Julio Cortázar",
  summary: null,
  summaryPending: false,
  rating: null,
  readingStatus: "pending",
  ownership: "owned",
  loan: null,
  coverUrl: null,
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
};

const png = () =>
  new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d])], "cover.png", {
    type: "image/png",
  });

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  URL.createObjectURL = vi.fn(() => "blob:preview");
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

function renderEditor() {
  const { container } = renderWithIntl(
    <QueryClientProvider client={makeQueryClient()}>
      <CoverEditor book={book} />
    </QueryClientProvider>,
  );
  const galleryInput = container.querySelector<HTMLInputElement>('input[type="file"]:not([capture])')!;
  return { pickFile: (file: File) => fireEvent.change(galleryInput, { target: { files: [file] } }) };
}

describe("CoverEditor", () => {
  it("shows the picked image before saving, then uploads it", async () => {
    fetchMock.mockResolvedValue(Response.json({ ...book, coverUrl: "/api/covers/x.webp" }));
    const { pickFile } = renderEditor();

    pickFile(png());

    expect(await screen.findByRole("img", { name: "Vista previa de la nueva portada" })).toHaveAttribute(
      "src",
      "blob:preview",
    );
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Guardar portada" }));

    await waitFor(() => expect(screen.queryByRole("img", { name: /Vista previa/ })).not.toBeInTheDocument());
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`/api/books/${book.id}/cover`);
    expect(init?.method).toBe("PUT");
    expect((init?.body as FormData).get("cover")).toBeInstanceOf(File);
  });

  it("warns about a file that isn't an image without uploading it", async () => {
    const { pickFile } = renderEditor();

    pickFile(new File(["hello"], "photo.jpg", { type: "image/jpeg" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Ese archivo no es una imagen");
    expect(screen.queryByRole("button", { name: "Guardar portada" })).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("explains the server's refusal of a file that is too big", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ error: { code: "FILE_TOO_LARGE", message: "x" } }, { status: 413 }),
    );
    const { pickFile } = renderEditor();
    pickFile(png());

    fireEvent.click(await screen.findByRole("button", { name: "Guardar portada" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("La imagen pesa más de 4 MB");
  });
});
