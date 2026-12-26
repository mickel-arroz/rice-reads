import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { QueryProvider } from "@/components/query/query-provider";
import type { Book } from "@/shared/books";
import { choose } from "@test/choose";
import { renderWithIntl } from "@test/render-with-intl";

import { BookPanel } from "./book-panel";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

const initial: Book = {
  id: "0f8e6c1a-3d2b-4c5e-9f7a-1b2c3d4e5f60",
  title: "Pedro Páramo",
  author: "Juan Rulfo",
  summary: "Un hijo busca a su padre.",
  summaryPending: false,
  rating: null,
  readingStatus: "reading",
  ownership: "owned",
  loan: null,
  coverUrl: null,
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
};

let book: Book;
let summaryFails = false;
const sent: { method: string; path: string; body: unknown }[] = [];
let users = 0;

beforeEach(() => {
  sent.length = 0;
  summaryFails = false;
  window.history.replaceState(null, "", `/library?book=${initial.id}`);
  vi.stubGlobal("fetch", async (path: string, { method = "GET", body }: RequestInit = {}) => {
    if (method !== "GET") sent.push({ method, path, body: body ? JSON.parse(String(body)) : undefined });
    if (path.startsWith("/api/collections")) return Response.json({ collections: [] });
    if (path.startsWith("/api/next-read")) return Response.json({ nextRead: null });
    if (path.endsWith("/summary")) {
      if (summaryFails) return Response.json({ error: { code: "RECOMMENDATIONS_UNAVAILABLE", message: "Más tarde." } }, { status: 503 });
      book = { ...book, summary: "Recién escrito." };
    }
    if (method === "PATCH") book = { ...book, ...JSON.parse(String(body)) };
    return Response.json(book);
  });
});
afterEach(() => vi.unstubAllGlobals());

async function openPanel(changes: Partial<Book> = {}) {
  book = { ...initial, ...changes };
  renderWithIntl(
    <QueryProvider userId={`panel-${++users}`}>
      <BookPanel />
    </QueryProvider>,
  );
  return screen.findByRole("dialog", { name: "Pedro Páramo" });
}

const sentTo = (end: string) => sent.filter(({ path }) => path.endsWith(end));

describe("BookPanel", () => {
  it("shows the book of the URL with its summary and its actions", async () => {
    const panel = await openPanel();

    expect(within(panel).getByText("Juan Rulfo")).toBeInTheDocument();
    expect(within(panel).getByText("Un hijo busca a su padre.")).toBeInTheDocument();
    expect(within(panel).getByRole("button", { name: "Editar" })).toBeEnabled();
    expect(within(panel).getByRole("button", { name: "Borrar" })).toBeEnabled();
    expect(sent).toHaveLength(0);
  });

  it("closes by taking the book out of the URL", async () => {
    const panel = await openPanel();

    fireEvent.click(within(panel).getByRole("button", { name: "Cerrar" }));

    await waitFor(() => expect(window.location.search).toBe(""));
  });

  it("edits the book without leaving the panel", async () => {
    await openPanel();
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));

    fireEvent.change(await screen.findByRole("textbox", { name: "Autor" }), { target: { value: "J. Rulfo" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

    expect(await screen.findByText("J. Rulfo")).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Autor" })).not.toBeInTheDocument();
  });

  it("has a missing summary written on its own, once, with no button for it", async () => {
    const panel = await openPanel({ summary: null });

    expect(await within(panel).findByText("Recién escrito.")).toBeInTheDocument();
    expect(sentTo("/summary")).toHaveLength(1);
    expect(within(panel).queryByRole("button", { name: /resumen/i })).not.toBeInTheDocument();
  });

  it("says why the summary couldn't be written, and doesn't insist", async () => {
    summaryFails = true;
    const panel = await openPanel({ summary: null });

    expect(await within(panel).findByText("Más tarde.")).toBeInTheDocument();
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(sentTo("/summary")).toHaveLength(1);
  });
});

describe("rating a book", () => {
  const markAs = (panel: HTMLElement, value: string) =>
    choose(within(panel).getByRole("combobox", { name: /estado de lectura/i }), value);
  const star = (name: string) => screen.findByRole("radio", { name });

  it("is offered on marking it as read, and the next read is chosen after answering", async () => {
    const panel = await openPanel();
    await markAs(panel, "Leído");

    fireEvent.click(await star("4,5 de 5 estrellas"));
    fireEvent.change(screen.getByRole("textbox", { name: /por qué/i }), { target: { value: "Los murmullos." } });
    expect(sentTo("/next-read")).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Guardar valoración" }));

    await waitFor(() => expect(sentTo("/next-read")).toHaveLength(1));
    expect(sent.find(({ body }) => (body as Partial<Book>)?.rating)?.body).toEqual({
      rating: { stars: 4.5, comment: "Los murmullos." },
    });
    await waitFor(() => expect(within(panel).getByRole("radio", { name: "4,5 de 5 estrellas" })).toBeChecked());
  });

  it("can be skipped, and the next read is chosen all the same", async () => {
    const panel = await openPanel();
    await markAs(panel, "Leído");

    fireEvent.click(await screen.findByRole("button", { name: "Ahora no" }));

    await waitFor(() => expect(sentTo("/next-read")).toHaveLength(1));
    expect(book.rating).toBeNull();
  });

  it("is offered on giving it up, without choosing a next read", async () => {
    const panel = await openPanel();
    await markAs(panel, "Abandonado");

    fireEvent.click(await star("0,5 de 5 estrellas"));
    fireEvent.click(screen.getByRole("button", { name: "Guardar valoración" }));

    await waitFor(() => expect(book.rating).toMatchObject({ stars: 0.5 }));
    expect(sentTo("/next-read")).toHaveLength(0);
  });

  it("is given right on the stars, and removed by choosing the same ones again", async () => {
    const panel = await openPanel({ readingStatus: "read" });
    const chosen = within(panel).getByRole("radio", { name: "3,5 de 5 estrellas" });

    fireEvent.click(chosen);
    await waitFor(() => expect(sent.at(-1)?.body).toEqual({ rating: { stars: 3.5, comment: null } }));
    expect(await within(panel).findByRole("button", { name: "Añadir un comentario" })).toBeEnabled();
    expect(chosen).toBeChecked();

    fireEvent.click(chosen);
    await waitFor(() => expect(sent.at(-1)?.body).toEqual({ rating: null }));
    expect(chosen).not.toBeChecked();
    expect(within(panel).queryByRole("button", { name: /comentario/ })).not.toBeInTheDocument();
  });

  it("can be changed or removed along with its comment", async () => {
    const panel = await openPanel({ readingStatus: "read", rating: { stars: 3, comment: "Bien." } });
    fireEvent.click(within(panel).getByRole("button", { name: "Editar el comentario" }));

    const question = await screen.findByRole("dialog", { name: /qué te pareció/i });
    fireEvent.click(within(question).getByRole("radio", { name: "3 de 5 estrellas" }));
    fireEvent.click(within(question).getByRole("button", { name: "Quitar valoración" }));

    await waitFor(() => expect(sent.at(-1)?.body).toEqual({ rating: null }));
  });

  it("needs stars to be saved", async () => {
    const panel = await openPanel();
    await markAs(panel, "Leído");

    fireEvent.click(await screen.findByRole("button", { name: "Guardar valoración" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Elige de media a cinco estrellas.");
    expect(sentTo(initial.id)).toHaveLength(1);
  });

  it("isn't offered before finishing the book", async () => {
    const panel = await openPanel();
    expect(within(panel).getByRole("img", { name: "Sin valorar" })).toBeInTheDocument();
    expect(within(panel).queryAllByRole("radio")).toHaveLength(0);
  });
});
