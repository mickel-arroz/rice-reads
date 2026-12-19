import { describe, expect, it } from "vitest";

import en from "./messages/en.json";
import es from "./messages/es.json";

type Catalog = { [key: string]: string | Catalog };

/** Every message as a dotted key path, e.g. `Nav.home`. */
function keyPaths(catalog: Catalog, prefix = ""): string[] {
  return Object.entries(catalog).flatMap(([key, value]) =>
    typeof value === "string" ? [prefix + key] : keyPaths(value, `${prefix}${key}.`),
  );
}

function messageAt(catalog: Catalog, path: string): unknown {
  return path.split(".").reduce<unknown>((node, key) => (node as Catalog)[key], catalog);
}

describe("message catalogs", () => {
  it("translate exactly the same keys in Spanish and English", () => {
    expect(keyPaths(en).sort()).toEqual(keyPaths(es).sort());
  });

  it.each([
    ["es", es],
    ["en", en],
  ] as const)("have no empty messages in %s", (_locale, catalog) => {
    const empty = keyPaths(catalog).filter((path) => !String(messageAt(catalog, path)).trim());
    expect(empty).toEqual([]);
  });
});
