import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, screen } from "@testing-library/react";
import { useState } from "react";
import { Toaster } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { makeQueryClient } from "@/components/query/query-client";
import type { Book, NewBook } from "@/shared/books";
import { renderWithIntl } from "@test/render-with-intl";

import { useAddBook } from "./book-queries";

// A saved change is confirmed with a toast whose text comes from what was saved.

const saved = (book: Partial<Book>): Book => ({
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
  ...book,
});

const newBook = (book: Partial<NewBook>) => ({ title: "Rayuela", author: "Julio Cortázar", ...book }) as NewBook;

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => vi.stubGlobal("fetch", fetchMock));
afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

/** Adds `book`, then unmounts the form at once, as a page that navigates away does. */
function AddThenLeave({ book }: { book: NewBook }) {
  const [open, setOpen] = useState(true);
  return open ? <AddButton book={book} onSent={() => setOpen(false)} /> : null;
}

function AddButton({ book, onSent }: { book: NewBook; onSent: () => void }) {
  const addBook = useAddBook();
  return (
    <button
      onClick={() => {
        addBook.mutate(book);
        onSent();
      }}
    >
      Añadir
    </button>
  );
}

function renderAdd(book: NewBook) {
  renderWithIntl(
    <QueryClientProvider client={makeQueryClient()}>
      <Toaster />
      <AddThenLeave book={book} />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Añadir" }));
}

describe("useAddBook", () => {
  it("confirms a book added to the library by its saved title, even after the form is gone", async () => {
    fetchMock.mockResolvedValue(Response.json(saved({ title: "Rayuela" })));
    renderAdd(newBook({ title: "rayuela " }));
    expect(await screen.findByText('"Rayuela" está en tu biblioteca.')).toBeInTheDocument();
  });

  it("confirms a wanted book as added to the wishlist", async () => {
    fetchMock.mockResolvedValue(Response.json(saved({ title: "Ficciones", ownership: "wanted" })));
    renderAdd(newBook({ title: "Ficciones", ownership: "wanted" }));
    expect(await screen.findByText('"Ficciones" está en tus deseados.')).toBeInTheDocument();
  });

  it("says nothing when the change fails (the form shows the error)", async () => {
    fetchMock.mockResolvedValue(Response.json({ error: { code: "INTERNAL", message: "x" } }, { status: 500 }));
    renderAdd(newBook({ title: "Bestiario" }));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByText(/Bestiario/)).not.toBeInTheDocument();
  });
});
