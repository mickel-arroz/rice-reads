import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BookCover } from "./book-cover";

const binding = (container: HTMLElement) => container.querySelector("[data-text='Rayuela']");
const skeleton = (container: HTMLElement) => container.querySelector("[data-slot='skeleton']");

describe("BookCover", () => {
  it("shows a skeleton while its image loads, never the binding", () => {
    const { container } = render(<BookCover book={{ title: "Rayuela", coverUrl: "/a.webp" }} alt="Portada" />);
    expect(skeleton(container)).toBeInTheDocument();
    expect(binding(container)).not.toBeInTheDocument();

    fireEvent.load(screen.getByRole("img", { name: "Portada" }));
    expect(skeleton(container)).not.toBeInTheDocument();
    expect(binding(container)).not.toBeInTheDocument();
  });

  it("shows the binding at once for a book without an image", () => {
    const { container } = render(<BookCover book={{ title: "Rayuela", coverUrl: null }} />);
    expect(binding(container)).toBeInTheDocument();
    expect(skeleton(container)).not.toBeInTheDocument();
  });

  it("falls back to the binding when its image fails, until there is another one", () => {
    const { container, rerender } = render(<BookCover book={{ title: "Rayuela", coverUrl: "/a.webp" }} alt="Portada" />);
    fireEvent.error(screen.getByRole("img", { name: "Portada" }));
    expect(screen.queryByRole("img", { name: "Portada" })).not.toBeInTheDocument();
    expect(binding(container)).toBeInTheDocument();

    rerender(<BookCover book={{ title: "Rayuela", coverUrl: "/b.webp" }} alt="Portada" />);
    expect(screen.getByRole("img", { name: "Portada" })).toHaveAttribute("src", "/b.webp");
  });
});
