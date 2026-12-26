import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { expect, it } from "vitest";

import { Combobox } from "./combobox";

function Authors() {
  const [authors, setAuthors] = useState<string[]>([]);
  return (
    <label>
      Autor
      <Combobox
        options={["Gabriel García Márquez", "Juan Rulfo", "Julio Cortázar"]}
        value={authors}
        onChange={setAuthors}
        placeholder="Cualquiera"
        summary={`${authors.length} autores`}
        emptyText="Nada"
        clearLabel="Quitar"
        openLabel="Abrir"
      />
      <output data-testid="chosen">{authors.join(", ") || "ninguno"}</output>
    </label>
  );
}

/** The field, with its list open. */
function open() {
  const input = screen.getByRole("combobox");
  act(() => input.focus());
  fireEvent.keyDown(input, { key: "ArrowDown" });
  return input;
}

it("finds an option by any of its words, without accents, and chooses several", async () => {
  render(<Authors />);
  const input = open();

  fireEvent.change(input, { target: { value: "marquez gab" } });
  const [option, ...others] = await screen.findAllByRole("option");
  expect(option).toHaveTextContent("Gabriel García Márquez");
  expect(others).toHaveLength(0);
  fireEvent.click(option);
  expect(screen.getByTestId("chosen")).toHaveTextContent("Gabriel García Márquez");

  // The list stays open for the next one.
  fireEvent.change(input, { target: { value: "rulfo" } });
  fireEvent.click(await screen.findByRole("option", { name: "Juan Rulfo" }));
  expect(screen.getByTestId("chosen")).toHaveTextContent("Gabriel García Márquez, Juan Rulfo");
  expect(input).toHaveAttribute("placeholder", "2 autores");

  fireEvent.click(screen.getByRole("button", { name: "Quitar" }));
  expect(input).toHaveValue("");
  expect(input).toHaveAttribute("placeholder", "Cualquiera");
  expect(screen.getByText("ninguno")).toBeInTheDocument();
});

it("says so when nothing matches", async () => {
  render(<Authors />);
  fireEvent.change(open(), { target: { value: "borges" } });
  expect(await screen.findByText("Nada")).toBeInTheDocument();
  expect(screen.queryAllByRole("option")).toHaveLength(0);
});
