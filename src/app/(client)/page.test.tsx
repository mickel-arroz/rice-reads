import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Home from "./page";

describe("home page", () => {
  it("introduces Rice Reads", () => {
    render(<Home />);

    expect(screen.getByRole("heading", { level: 1, name: "Rice Reads" })).toBeInTheDocument();
  });
});
