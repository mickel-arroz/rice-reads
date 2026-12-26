import { act, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { QueryProvider } from "@/components/query/query-provider";
import type { Book } from "@/shared/books";

import { renderWithIntl } from "../../../test/render-with-intl";
import { BookPanel } from "./book-panel";
import { LibraryView } from "./library-view";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

// The refetches that keep tabs and devices in step (ADR 0004) happen while the
// user is looking at the page: they must not wipe what is on screen.

/** A different user per render, so no test restores the cache another one saved. */
let users = 0;
const newUser = () => `user-${++users}`;

const book: Book = {
  id: "0f8e6c1a-3d2b-4c5e-9f7a-1b2c3d4e5f60",
  title: "Pedro Páramo",
  author: "Juan Rulfo",
  summary: "Un hijo busca a su padre.",
  summaryPending: false,
  rating: null,
  readingStatus: "pending",
  ownership: "owned",
  loan: null,
  coverUrl: null,
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
};

const bffError = (status: number) =>
  Response.json({ error: { code: "INTERNAL", message: "failed" } }, { status });

/** Answers the BFF calls about books with `responses` in order, repeating the last one. */
function serveBff(...responses: (() => Response)[]) {
  const fetch = vi.fn(async (input: string) => {
    if (input.startsWith("/api/collections")) return Response.json({ collections: [] });
    if (input.startsWith("/api/next-read")) return Response.json({ nextRead: null });
    if (input.startsWith("/api/books/authors")) return Response.json({ authors: [] });
    return (responses.length > 1 ? responses.shift()! : responses[0])();
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

/** The user leaves the tab and comes back, which refetches what it shows. */
async function returnToTab() {
  act(() => {
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange", { bubbles: true }));
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
    document.dispatchEvent(new Event("visibilitychange", { bubbles: true }));
  });
  // Past every retry of a failing refetch.
  await act(() => vi.advanceTimersByTimeAsync(10_000));
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.stubGlobal("IntersectionObserver", class { observe() {} disconnect() {} });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("a background refresh", () => {
  it("keeps the library on screen when it fails", async () => {
    const fetch = serveBff(() => Response.json({ books: [book], total: 1, libraryTotal: 1, nextCursor: null }), () => bffError(500));
    renderWithIntl(<QueryProvider userId={newUser()}><LibraryView /></QueryProvider>);
    expect(await screen.findByRole("link", { name: "Pedro Páramo" })).toBeInTheDocument();

    await returnToTab();

    expect(fetch.mock.calls.length).toBeGreaterThan(1);
    expect(screen.getByRole("link", { name: "Pedro Páramo" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  // The panel shows the book of the URL.
  const openPanel = () => window.history.replaceState(null, "", `/library?book=${book.id}`);
  afterEach(() => window.history.replaceState(null, "", "/library"));

  it("keeps a book and its open dialog on screen when it fails", async () => {
    openPanel();
    const fetch = serveBff(() => Response.json(book), () => bffError(500));
    renderWithIntl(<QueryProvider userId={newUser()}><BookPanel /></QueryProvider>);
    (await screen.findByRole("button", { name: "Borrar" })).click();
    expect(await screen.findByRole("alertdialog")).toBeInTheDocument();

    await returnToTab();

    expect(fetch.mock.calls.length).toBeGreaterThan(1);
    expect(screen.getByRole("alertdialog")).toHaveTextContent('¿Borrar "Pedro Páramo"?');
  });

  it("shows the changes made elsewhere and keeps the open dialog", async () => {
    openPanel();
    serveBff(() => Response.json(book), () => Response.json({ ...book, title: "El llano en llamas" }));
    renderWithIntl(<QueryProvider userId={newUser()}><BookPanel /></QueryProvider>);
    (await screen.findByRole("button", { name: "Borrar" })).click();
    expect(await screen.findByRole("alertdialog")).toBeInTheDocument();

    await returnToTab();

    expect(screen.getByRole("alertdialog")).toHaveTextContent('¿Borrar "El llano en llamas"?');
  });

  it("says so when the book was deleted elsewhere", async () => {
    openPanel();
    serveBff(() => Response.json(book), () => bffError(404));
    renderWithIntl(<QueryProvider userId={newUser()}><BookPanel /></QueryProvider>);
    expect(await screen.findByRole("heading", { name: "Pedro Páramo" })).toBeInTheDocument();

    await returnToTab();

    expect(screen.getByRole("alert")).toHaveTextContent("Este libro no existe o ya no está en tu biblioteca.");
  });
});
