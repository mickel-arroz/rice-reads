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
  readingStatus?: string;
  ownership?: string;
  loan?: { to: string; since: string };
};

// A library that reads like a real one: classics, a loan, a wish.
const library: Seed[] = [
  { title: "Rayuela", author: "Julio Cortázar", readingStatus: "read", ownership: "lent", loan: { to: "Ana", since: "2026-10-14" } },
  { title: "Cien años de soledad", author: "Gabriel García Márquez", readingStatus: "read" },
  {
    title: "Ficciones",
    author: "Jorge Luis Borges",
    readingStatus: "reading",
  },
  { title: "Doña Bárbara", author: "Rómulo Gallegos", readingStatus: "pending" },
  { title: "Las venas abiertas de América Latina", author: "Eduardo Galeano", readingStatus: "abandoned" },
  { title: "Persépolis", author: "Marjane Satrapi", ownership: "wanted" },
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
  await expect(page.getByRole("dialog", { name: "Ficciones" })).toBeVisible();
  await capture(page, "book-mobile-dark", "dark");

  await page.goto("/recommendations");
  await page.getByRole("button", { name: "Recomiéndame libros" }).click();
  await expect(page.getByRole("heading", { name: "Pedro Páramo" })).toBeVisible();
  await capture(page, "recommendations-mobile-dark", "dark");
});

test("the image of a shared link", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  // The landing's name and shelf, set for the card. Centred: some apps crop it to a square.
  await page.evaluate(() => {
    const name = document.querySelector("h1")!.cloneNode(true) as HTMLElement;
    name.style.cssText = "font-size:120px;line-height:1;text-align:center;margin:0";
    const shelf = document.querySelector("main [aria-hidden] .shadow-shelf")!.parentElement!.cloneNode(true) as HTMLElement;
    shelf.style.cssText = "width:1080px;margin:0 auto";
    // The clone doesn't finish the entrance of the books.
    for (const book of shelf.querySelectorAll<HTMLElement>("[style*=opacity]")) {
      book.style.opacity = "1";
      book.style.maxWidth = "196px";
    }
    const card = document.createElement("div");
    card.className = "bg-background";
    card.style.cssText =
      "position:fixed;inset:0;z-index:999;display:flex;flex-direction:column;justify-content:space-between;padding:52px 0 56px";
    card.append(name, shelf);
    document.body.append(card);
  });
  await page.waitForTimeout(400);
  const png = await page.screenshot({ animations: "disabled" });
  // Under 300 KB: WhatsApp leaves out heavier ones.
  await sharp(png).jpeg({ quality: 88, mozjpeg: true }).toFile(join(process.cwd(), "src", "app", "opengraph-image.jpg"));
});
