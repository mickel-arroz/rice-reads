import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { brandColors } from "./brand-colors";

const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
/** The value of a custom property in the `:root` (light) or `.dark` block. */
function token(block: ":root" | ".dark", name: string): string | undefined {
  const body = css.slice(css.indexOf(`${block} {`)).split("}")[0];
  return body.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1].trim();
}

describe("brandColors", () => {
  it("matches the tokens of globals.css", () => {
    expect(token(":root", "background")).toBe(brandColors.paper);
    expect(token(".dark", "background")).toBe(brandColors.prussian);
    expect(token(":root", "primary")).toBe(brandColors.cyanotype);
  });
});
