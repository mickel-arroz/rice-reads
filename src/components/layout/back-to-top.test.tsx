import { fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithIntl } from "@test/render-with-intl";

import { BackToTop } from "./back-to-top";

const reducedMotion = vi.hoisted(() => ({ value: false }));
vi.mock("motion/react", () => ({ useReducedMotion: () => reducedMotion.value }));

const scrollTo = vi.fn();
function scrollPageTo(y: number) {
  Object.defineProperty(window, "scrollY", { value: y, configurable: true });
  fireEvent.scroll(window);
}

beforeEach(() => vi.stubGlobal("scrollTo", scrollTo));
afterEach(() => {
  scrollPageTo(0);
  scrollTo.mockReset();
  reducedMotion.value = false;
  vi.unstubAllGlobals();
});

describe("BackToTop", () => {
  it("appears after scrolling past a screen", () => {
    renderWithIntl(<BackToTop />);
    const button = screen.getByRole("button", { name: "Volver arriba" });
    expect(button).toHaveClass("invisible");

    scrollPageTo(window.innerHeight + 1);
    expect(button).not.toHaveClass("invisible");
    scrollPageTo(10);
    expect(button).toHaveClass("invisible");
  });

  it.each([
    [false, "smooth"],
    [true, "auto"],
  ])("scrolls to the top (reduced motion: %s)", (reduced, behavior) => {
    reducedMotion.value = reduced;
    renderWithIntl(<BackToTop />);
    scrollPageTo(5000);

    fireEvent.click(screen.getByRole("button", { name: "Volver arriba" }));

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior });
  });
});
