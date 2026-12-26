import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { QueryProvider } from "@/components/query/query-provider";
import type { Book, BookPage } from "@/shared/books";
import { renderWithIntl } from "@test/render-with-intl";

import { LibraryView } from "./library-view";

vi.mock("next/navigation", async () => {
  const { useSyncExternalStore } = await import("react");
  const subscribe = (notify: () => void) => {
    window.addEventListener("test:url", notify);
    return () => window.removeEventListener("test:url", notify);
  };
  const go = (url: string) => {
    window.history.replaceState(null, "", url);
    window.dispatchEvent(new Event("test:url"));
  };
  return {
    useRouter: () => ({ push: go, replace: go }),
    usePathname: () => "/library",
    useSearchParams: () => new URLSearchParams(useSyncExternalStore(subscribe, () => window.location.search, () => "")),
  };
});

const makeBook = (number: number): Book => ({
  id: `0f8e6c1a-3d2b-4c5e-9f7a-${String(number).padStart(12, "0")}`,
  title: `Mundodisco ${number}`,
  author: "Terry Pratchett",
  summary: null,
  summaryPending: false,
  rating: null,
  readingStatus: "pending",
  ownership: "owned",
  loan: null,
  coverUrl: null,
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
});

const library = Array.from({ length: 30 }, (_, index) => makeBook(index + 1));

/** The server: it searches the whole library and answers in batches of 24. */
function answerPage(url: URL): BookPage {
  const q = url.searchParams.get("q");
  const found = q ? library.filter(({ title }) => title.endsWith(` ${q}`)) : library;
  const start = Number(url.searchParams.get("cursor") ?? 0);
  const next = start + 24;
  return {
    books: found.slice(start, next),
    total: found.length,
    libraryTotal: library.length,
    nextCursor: next < found.length ? String(next) : null,
  };
}

/** Waits for this before answering the next batches, so their skeletons can be seen. */
let batchGate = Promise.resolve();
let batchFails = false;
const asked: URL[] = [];
let endReached: (() => void) | undefined;
let users = 0;

beforeEach(() => {
  asked.length = 0;
  batchGate = Promise.resolve();
  batchFails = false;
  window.history.replaceState(null, "", "/library");
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        endReached = () => callback([{ isIntersecting: true }]);
      }
      observe() {}
      disconnect() {
        endReached = undefined;
      }
    },
  );
  vi.stubGlobal("fetch", async (input: string) => {
    const url = new URL(input, "http://localhost");
    if (url.pathname === "/api/books/authors") return Response.json({ authors: ["Terry Pratchett"] });
    if (url.pathname === "/api/collections") return Response.json({ collections: [] });
    if (url.pathname === "/api/next-read") return Response.json({ nextRead: null });
    asked.push(url);
    if (url.searchParams.has("cursor")) {
      await batchGate;
      if (batchFails) return Response.json({ error: { code: "INTERNAL", message: "x" } }, { status: 400 });
    }
    return Response.json(answerPage(url));
  });
});
afterEach(() => vi.unstubAllGlobals());

const renderLibrary = () =>
  renderWithIntl(
    <QueryProvider userId={`library-${++users}`}>
      <LibraryView />
    </QueryProvider>,
  );

const titles = () => screen.queryAllByRole("heading", { level: 2 });
const skeletons = () => document.querySelectorAll("[data-slot=book-card-skeleton]");

describe("LibraryView", () => {
  it("shows the first batch and counts every book of the library, not the loaded ones", async () => {
    renderLibrary();

    expect(skeletons().length).toBeGreaterThan(0);
    expect(await screen.findByText("30 libros")).toBeInTheDocument();
    expect(titles()).toHaveLength(24);
    expect(skeletons()).toHaveLength(0);
  });

  it("asks for the next batch on reaching the end, with a skeleton for each book on its way", async () => {
    let open = () => {};
    batchGate = new Promise((resolve) => (open = resolve));
    renderLibrary();
    await screen.findByText("30 libros");
    await waitFor(() => expect(endReached).toBeDefined());

    act(() => endReached!());

    await waitFor(() => expect(skeletons()).toHaveLength(6));
    expect(titles()).toHaveLength(24);
    open();
    await waitFor(() => expect(titles()).toHaveLength(30));
    expect(skeletons()).toHaveLength(0);
    expect(asked.filter((url) => url.searchParams.has("cursor"))).toHaveLength(1);
  });

  it("offers to retry a batch that fails and keeps the books it has", async () => {
    batchFails = true;
    renderLibrary();
    await screen.findByText("30 libros");
    await waitFor(() => expect(endReached).toBeDefined());
    act(() => endReached!());

    expect(await screen.findByRole("alert", {}, { timeout: 4000 })).toHaveTextContent("No se pudieron cargar más libros.");
    expect(titles()).toHaveLength(24);
    batchFails = false;
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));

    await waitFor(() => expect(titles()).toHaveLength(30));
  });

  it("has the server search the whole library and says how many match", async () => {
    renderLibrary();
    await screen.findByText("30 libros");

    fireEvent.change(screen.getByRole("searchbox", { name: /buscar/i }), { target: { value: "29" } });

    expect(await screen.findByText("1 de 30 libros")).toBeInTheDocument();
    expect(titles().map((title) => title.textContent)).toEqual(["Mundodisco 29"]);
    expect(asked.at(-1)!.searchParams.get("q")).toBe("29");
  });

  it("filters and orders from the two icon buttons of the search bar", async () => {
    renderLibrary();
    await screen.findByText("30 libros");
    const bar = screen.getByRole("search");

    fireEvent.click(within(bar).getByRole("button", { name: "Filtros" }));
    fireEvent.click(await screen.findByRole("checkbox", { name: "Leyendo" }));
    await waitFor(() => expect(asked.at(-1)!.searchParams.getAll("status")).toEqual(["reading"]));
    expect(within(bar).getByRole("button", { name: /1/ })).toBeInTheDocument();

    const sort = within(bar).getAllByRole("button").at(-1)!;
    fireEvent.mouseDown(sort);
    fireEvent.click(sort);
    fireEvent.click((await screen.findAllByRole("menuitemradio"))[1]);
    await waitFor(() => expect(asked.at(-1)!.searchParams.get("sort")).toBeTruthy());
  });
});
