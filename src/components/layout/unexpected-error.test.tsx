import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { renderWithIntl } from "../../../test/render-with-intl";
import { UnexpectedError } from "./unexpected-error";

describe("UnexpectedError", () => {
  it("says what happened, tries again and offers a way out", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const error = new Error("boom");
    const retry = vi.fn();
    renderWithIntl(<UnexpectedError error={error} retry={retry} />);

    expect(screen.getByRole("alert")).toHaveTextContent("No se pudo mostrar esta página");
    expect(screen.queryByText(/boom/)).not.toBeInTheDocument();
    expect(log).toHaveBeenCalledWith("[page]", error);
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(retry).toHaveBeenCalledOnce();
    expect(screen.getByRole("link", { name: "Volver al inicio" })).toHaveAttribute("href", "/");
    log.mockRestore();
  });
});
