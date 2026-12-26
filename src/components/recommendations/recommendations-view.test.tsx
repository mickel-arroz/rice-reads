import { onlineManager, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { OfflineNotice } from "@/components/offline/offline-notice";
import { makeQueryClient } from "@/components/query/query-client";
import type { Book } from "@/shared/books";
import type { RecommendationsResponse } from "@/shared/recommendations";
import { renderWithIntl } from "@test/render-with-intl";

import { RecommendationsView } from "./recommendations-view";

const readBook: Book = {
  id: "8f0c2a4e-8f8d-4a43-9c55-1b1a3f4f7e10",
  title: "Rayuela",
  author: "Julio Cortázar",
  summary: null,
  summaryPending: false,
  rating: null,
  readingStatus: "read",
  ownership: "owned",
  loan: null,
  coverUrl: null,
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
};

const answer: RecommendationsResponse = {
  recommendations: [
    { title: "Pedro Páramo", author: "Juan Rulfo", synopsis: "Juan Preciado viaja a Comala." },
  ],
};

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockImplementation(async (input) =>
    String(input).startsWith("/api/recommendations") ? Response.json(answer) : Response.json({ books: [readBook], total: 1, libraryTotal: 1, nextCursor: null }),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
  act(() => onlineManager.setOnline(true));
});

function renderView() {
  renderWithIntl(
    <QueryClientProvider client={makeQueryClient()}>
      <OfflineNotice />
      <RecommendationsView />
    </QueryClientProvider>,
  );
}

const goOffline = () => act(() => window.dispatchEvent(new Event("offline")));

describe("RecommendationsView offline (read-only, ADR 0005)", () => {
  it("can't ask for recommendations without a connection, and says why", async () => {
    renderView();
    const ask = await screen.findByRole("button", { name: "Recomiéndame libros" });
    expect(ask).toBeEnabled();

    goOffline();

    expect(ask).toBeDisabled();
    expect(ask).toHaveAccessibleDescription(/sin conexión/i);
  });

  it("keeps the recommendations it has, but can't add one or ask again", async () => {
    renderView();
    fireEvent.click(await screen.findByRole("button", { name: "Recomiéndame libros" }));
    const add = await screen.findByRole("button", { name: 'Añadir "Pedro Páramo" a mis libros deseados' });

    goOffline();

    expect(screen.getByRole("heading", { name: "Pedro Páramo" })).toBeInTheDocument();
    expect(add).toBeDisabled();
    expect(add).toHaveAccessibleDescription(/sin conexión/i);
    expect(screen.getByRole("button", { name: "Otras recomendaciones" })).toBeDisabled();
    expect(fetchMock).not.toHaveBeenCalledWith("/api/books", expect.objectContaining({ method: "POST" }));
  });
});
