import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { renderWithIntl } from "../../../test/render-with-intl";
import { Landing } from "./landing";

describe("landing page", () => {
  it("explains what Rice Reads is and has one way in: logging in", () => {
    renderWithIntl(<Landing />);

    expect(screen.getByRole("heading", { level: 1, name: "Rice Reads" })).toBeInTheDocument();
    expect(screen.getByText(/Rice Reads es tu biblioteca personal/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Entrar" })).toHaveAttribute("href", "/login");
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  it("speaks English when the app language is English", () => {
    renderWithIntl(<Landing />, { locale: "en" });

    expect(screen.getByText(/Rice Reads is your personal library/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login");
  });
});
