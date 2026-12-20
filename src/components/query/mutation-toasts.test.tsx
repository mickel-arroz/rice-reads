import { QueryClientProvider, useMutation } from "@tanstack/react-query";
import { fireEvent, screen } from "@testing-library/react";
import { Toaster } from "sonner";
import { describe, expect, it } from "vitest";

import { renderWithIntl } from "@test/render-with-intl";

import { MutationToasts } from "./mutation-toasts";
import { makeQueryClient } from "./query-client";

function AddBook({ title, fail = false }: { title: string; fail?: boolean }) {
  const addBook = useMutation({
    mutationFn: async (book: { title: string }) => {
      if (fail) throw new Error("offline");
      return { id: "1", ...book };
    },
    meta: { toast: "bookAdded" },
  });
  return <button onClick={() => addBook.mutate({ title })}>Añadir</button>;
}

function renderApp(ui: React.ReactElement) {
  renderWithIntl(
    <QueryClientProvider client={makeQueryClient()}>
      <Toaster />
      <MutationToasts />
      {ui}
    </QueryClientProvider>,
  );
}

describe("MutationToasts", () => {
  it("confirms a saved change with the mutation's message", async () => {
    renderApp(<AddBook title="Rayuela" />);
    fireEvent.click(screen.getByRole("button", { name: "Añadir" }));
    expect(await screen.findByText("«Rayuela» está en tu biblioteca.")).toBeInTheDocument();
  });

  it("says nothing when the change fails (the form shows the error)", async () => {
    renderApp(<AddBook title="Ficciones" fail />);
    fireEvent.click(screen.getByRole("button", { name: "Añadir" }));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByText(/Ficciones/)).not.toBeInTheDocument();
  });
});
