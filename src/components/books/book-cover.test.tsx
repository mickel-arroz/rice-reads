import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BookCover } from "./book-cover";

describe("BookCover", () => {
  it("falls back to the binding when its image fails, until there is another one", () => {
    const { rerender } = render(<BookCover book={{ title: "Rayuela", coverUrl: "/a.webp" }} alt="Portada" />);
    fireEvent.error(screen.getByRole("img", { name: "Portada" }));
    expect(screen.queryByRole("img", { name: "Portada" })).not.toBeInTheDocument();

    rerender(<BookCover book={{ title: "Rayuela", coverUrl: "/b.webp" }} alt="Portada" />);
    expect(screen.getByRole("img", { name: "Portada" })).toHaveAttribute("src", "/b.webp");
  });
});
