import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { expect, it } from "vitest";

import { Combobox } from "./combobox";

function Authors() {
  const [author, setAuthor] = useState<string | null>(null);
  return (
    <label>
      Autor
      <Combobox
        options={["Gabriel García Márquez", "Juan Rulfo", "Julio Cortázar"]}
        value={author}
        onChange={setAuthor}
        emptyText="Nada"
        clearLabel="Quitar"
        openLabel="Abrir"
      />
      <output>{author ?? "ninguno"}</output>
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

it("finds an option by any of its words, without accents, and clears it", async () => {
  render(<Authors />);
  const input = open();

  fireEvent.change(input, { target: { value: "marquez gab" } });
  const [option, ...others] = await screen.findAllByRole("option");
  expect(option).toHaveTextContent("Gabriel García Márquez");
  expect(others).toHaveLength(0);
  fireEvent.click(option);
  expect(input).toHaveValue("Gabriel García Márquez");
  expect(screen.getByRole("status")).toHaveTextContent("Gabriel García Márquez");

  fireEvent.click(screen.getByRole("button", { name: "Quitar" }));
  expect(input).toHaveValue("");
  expect(screen.getByText("ninguno")).toBeInTheDocument();
});

it("says so when nothing matches", async () => {
  render(<Authors />);
  fireEvent.change(open(), { target: { value: "borges" } });
  expect(await screen.findByText("Nada")).toBeInTheDocument();
  expect(screen.queryAllByRole("option")).toHaveLength(0);
});
