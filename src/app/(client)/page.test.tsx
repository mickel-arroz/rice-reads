import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { renderWithIntl } from "../../../test/render-with-intl";
import Home from "./page";

describe("landing page", () => {
  it("explains what Rice Reads is and invites visitors to sign up or log in", () => {
    renderWithIntl(<Home />);

    expect(screen.getByRole("heading", { level: 1, name: "Rice Reads" })).toBeInTheDocument();
    expect(screen.getByText(/Rice Reads es tu biblioteca personal/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Crear cuenta" })).toHaveAttribute("href", "/register");
    expect(screen.getByRole("link", { name: "Entrar" })).toHaveAttribute("href", "/login");
  });

  it("speaks English when the app language is English", () => {
    renderWithIntl(<Home />, { locale: "en" });

    expect(screen.getByText(/Rice Reads is your personal library/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign up" })).toHaveAttribute("href", "/register");
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login");
  });
});
