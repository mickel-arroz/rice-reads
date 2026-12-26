import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { renderWithIntl } from "../../../../test/render-with-intl";
import About from "./page";

describe("About page", () => {
  it("shows the author's biography", () => {
    renderWithIntl(<About />);

    expect(screen.getByRole("heading", { level: 1, name: "Acerca de Rice Reads" })).toBeInTheDocument();
    expect(screen.getByText(/Soy Mickel Arroz/)).toBeInTheDocument();
  });

  it.each([
    ["GitHub", "https://github.com/mickel-arroz"],
    ["LinkedIn", "https://www.linkedin.com/in/mickel-arroz"],
    ["Portafolio", "https://portfolio-mickel-arroz.vercel.app/"],
  ])("links to the author's %s in a new tab", (name, href) => {
    renderWithIntl(<About />);

    const link = screen.getByRole("link", { name: new RegExp(`^${name}`) });
    expect(link).toHaveAttribute("href", href);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"));
  });

  it("speaks English when the app language is English", () => {
    renderWithIntl(<About />, { locale: "en" });

    expect(screen.getByRole("heading", { level: 1, name: "About Rice Reads" })).toBeInTheDocument();
    expect(screen.getByText(/I'm Mickel Arroz/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Portfolio/ })).toBeInTheDocument();
  });
});
