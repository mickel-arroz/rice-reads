import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { NewBook } from "@/shared/books";
import { renderWithIntl } from "@test/render-with-intl";

import { BookForm, emptyBookValues } from "./book-form";

function renderForm() {
  const onSubmit = vi.fn<(book: NewBook) => Promise<void>>(async () => {});
  renderWithIntl(<BookForm defaultValues={emptyBookValues()} cancelHref="/library" onSubmit={onSubmit} />);
  fireEvent.change(screen.getByRole("textbox", { name: "Título" }), { target: { value: "Rayuela" } });
  fireEvent.change(screen.getByRole("textbox", { name: "Autor" }), { target: { value: "Julio Cortázar" } });
  return onSubmit;
}

const ownership = () => screen.getByRole("combobox", { name: "Posesión" });
const save = () => fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

describe("BookForm status", () => {
  it("adds a book pending and in my library by default", async () => {
    const onSubmit = renderForm();
    save();
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      title: "Rayuela",
      ownership: "owned",
      readingStatus: "pending",
      loan: null,
    });
  });

  it("gives a wanted book no reading status", async () => {
    const onSubmit = renderForm();
    fireEvent.change(ownership(), { target: { value: "wanted" } });

    expect(screen.queryByRole("combobox", { name: "Estado de lectura" })).not.toBeInTheDocument();
    expect(screen.getByText("Un libro deseado aún no tiene estado de lectura.")).toBeInTheDocument();
    save();
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ ownership: "wanted", readingStatus: null, loan: null });
  });

  it("asks to whom a lent book is lent before saving it", async () => {
    const onSubmit = renderForm();
    fireEvent.change(ownership(), { target: { value: "lent" } });
    fireEvent.change(screen.getByRole("combobox", { name: "Estado de lectura" }), { target: { value: "read" } });

    save();
    expect(await screen.findByText("Escribe a quién se lo prestas.")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.change(screen.getByRole("textbox", { name: "¿A quién?" }), { target: { value: " Ana " } });
    fireEvent.change(screen.getByLabelText("Desde"), { target: { value: "2026-03-02" } });
    save();
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      ownership: "lent",
      readingStatus: "read",
      loan: { to: "Ana", since: "2026-03-02" },
    });
  });
});
