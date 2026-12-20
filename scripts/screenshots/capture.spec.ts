import { mkdir } from "node:fs/promises";
import { join } from "node:path";

import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";

// Run from the repo root (`pnpm screenshots`).
const out = join(process.cwd(), "docs", "screenshots");

const desktop = { width: 1280, height: 800 };
const mobile = { width: 390, height: 844 };

type Seed = {
  title: string;
  author: string;
  categories: string[];
  readingStatus?: string;
  ownership?: string;
  loan?: { to: string; since: string };
  description?: string;
};

// A library that reads like a real one: classics, a loan, a wish.
const library: Seed[] = [
  { title: "Rayuela", author: "Julio Cortázar", categories: ["F"], readingStatus: "read", ownership: "lent", loan: { to: "Ana", since: "2026-10-14" } },
  { title: "Cien años de soledad", author: "Gabriel García Márquez", categories: ["F"], readingStatus: "read" },
  {
    title: "Ficciones",
    author: "Jorge Luis Borges",
    categories: ["F"],
    readingStatus: "reading",
    description: "Diecisiete cuentos donde caben bibliotecas infinitas, laberintos y un mapa del tamaño del imperio.",
  },
  { title: "Doña Bárbara", author: "Rómulo Gallegos", categories: ["F"], readingStatus: "pending" },
  { title: "Las venas abiertas de América Latina", author: "Eduardo Galeano", categories: ["N", "J"], readingStatus: "abandoned" },
  { title: "Persépolis", author: "Marjane Satrapi", categories: ["X"], ownership: "wanted" },
];

async function signUpWithLibrary(page: Page) {
  // Every capture run poses as a new client (Better Auth rate-limits sign-ups per IP).
  await page.context().setExtraHTTPHeaders({ "x-forwarded-for": `10.9.${Math.floor(Math.random() * 250)}.7` });
  await page.goto("/register");
  await page.getByLabel("Nombre").fill("Lucía");
  await page.getByLabel("Correo electrónico").fill(`lucia-${crypto.randomUUID()}@example.com`);
  await page.getByLabel("Contraseña").fill("s3cret-password");
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page).toHaveURL("/library");
  for (const book of library.toReversed()) {
    const response = await page.request.post("/api/books", { data: book });
    expect(response.status()).toBe(201);
  }
}

async function capture(page: Page, name: string, theme: "light" | "dark") {
  await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(400);
  const png = await page.screenshot({ animations: "disabled" });
  await sharp(png).webp({ quality: 80 }).toFile(join(out, `${name}.webp`));
}

test("README screenshots", async ({ page }) => {
  await mkdir(out, { recursive: true });

  await page.setViewportSize(desktop);
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await capture(page, "landing-desktop-light", "light");

  await signUpWithLibrary(page);
  await page.goto("/library");
  await expect(page.getByRole("heading", { name: "Rayuela" })).toBeVisible();
  await capture(page, "library-desktop-light", "light");
  await capture(page, "library-desktop-dark", "dark");

  await page.setViewportSize(mobile);
  await page.goto("/library");
  await expect(page.getByRole("heading", { name: "Rayuela" })).toBeVisible();
  await capture(page, "library-mobile-light", "light");

  await page.getByRole("link", { name: "Ficciones" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Ficciones" })).toBeVisible();
  await capture(page, "book-mobile-dark", "dark");

  await page.goto("/recommendations");
  await page.getByRole("button", { name: "Recomiéndame libros" }).click();
  await expect(page.getByRole("heading", { name: "Pedro Páramo" })).toBeVisible();
  await capture(page, "recommendations-mobile-dark", "dark");
});
