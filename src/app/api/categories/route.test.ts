import { describe, expect, it } from "vitest";

import { jsonRequest } from "@test/bff";

import { GET } from "./route";

function getCategories(headers: HeadersInit) {
  return GET(jsonRequest("GET", "/api/categories", { headers }));
}

describe("GET /api/categories", () => {
  it("lists Thema's main subject sections with Spanish labels", async () => {
    const response = await getCategories({ "accept-language": "es-ES,es;q=0.9" });

    expect(response.status).toBe(200);
    const { categories } = await response.json();
    expect(categories).toHaveLength(20);
    expect(categories).toContainEqual({ code: "F", label: "Ficción" });
    expect(categories).toContainEqual({ code: "X", label: "Novela gráfica, cómics, manga, dibujos animados" });
  });

  it("labels them in English when the user picked English", async () => {
    const response = await getCategories({ cookie: "NEXT_LOCALE=en", "accept-language": "es" });

    const { categories } = await response.json();
    expect(categories).toContainEqual({ code: "F", label: "Fiction" });
    expect(categories).toContainEqual({ code: "Y", label: "Children's, Teenage and Educational" });
  });

  it("doesn't need a session", async () => {
    expect((await getCategories({})).status).toBe(200);
  });
});
