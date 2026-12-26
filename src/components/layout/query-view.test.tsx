import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { QueryView } from "./query-view";

const labels = { loading: "Cargando…", skeleton: <hr />, error: "No se pudo cargar.", retry: "Reintentar" };

function view(query: { data: string[] | undefined; isPending: boolean }, refetch = vi.fn()) {
  render(
    <QueryView query={{ ...query, refetch }} {...labels}>
      {(books) => <p>{books.join(", ")}</p>}
    </QueryView>,
  );
  return refetch;
}

describe("QueryView", () => {
  it("shows the skeleton until there is data, and says so to screen readers", () => {
    view({ data: undefined, isPending: true });
    expect(screen.getByRole("status")).toHaveTextContent("Cargando…");
    expect(screen.getByRole("status")).toHaveClass("sr-only");
    expect(screen.getByRole("separator")).toBeInTheDocument();
  });

  it("offers a retry when nothing could be loaded", () => {
    const refetch = view({ data: undefined, isPending: false });
    expect(screen.getByRole("alert")).toHaveTextContent("No se pudo cargar.");
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(refetch).toHaveBeenCalled();
  });

  it("keeps showing loaded data when a background refresh fails", () => {
    // A failed refetch leaves the last data in place: there is no alert.
    view({ data: ["Rayuela"], isPending: false });
    expect(screen.getByText("Rayuela")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
