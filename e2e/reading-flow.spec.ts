import { expect, test, type Page } from "@playwright/test";

import { choose } from "./choose";

// Better Auth rate-limits sign-up per client IP: every test poses as its own client.
test.beforeEach(async ({ context }) => {
  const octet = () => Math.floor(Math.random() * 254) + 1;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` });
});

test.use({ locale: "es-ES" });

/** Signs up a new reader with `books` (added through the BFF) and opens the library. */
async function readerWith(page: Page, books: { title: string; author: string }[]) {
  await page.goto("/register");
  await page.getByLabel("Nombre").fill("Lectora");
  await page.getByLabel("Correo electrónico").fill(`reader-${crypto.randomUUID()}@example.com`);
  await page.getByLabel("Contraseña").fill("s3cret-password");
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page).toHaveURL("/library");
  for (const data of books) expect((await page.request.post("/api/books", { data })).status()).toBe(201);
  await page.reload();
}

const titles = (page: Page) => page.getByRole("main").getByRole("article");

test("a long library loads as the reader scrolls, and a button goes back to the top", async ({ page }) => {
  await readerWith(
    page,
    Array.from({ length: 40 }, (_, index) => ({ title: `Mundodisco ${index + 1}`, author: "Terry Pratchett" })),
  );
  await expect(page.getByText("40 libros")).toBeVisible();
  expect(await titles(page).count()).toBeLessThan(40);
  const backToTop = page.getByRole("button", { name: "Volver arriba" });
  await expect(backToTop).toBeHidden();

  await titles(page).last().scrollIntoViewIfNeeded();
  await expect(titles(page)).toHaveCount(40);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await backToTop.click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(backToTop).toBeHidden();
});

test("a reader opens a book in the panel, goes back, finishes it, rates it and gets the next read", async ({ page }) => {
  await readerWith(page, [{ title: "Rayuela", author: "Julio Cortázar" }]);

  // The panel is part of the history: "back" closes it, and a link opens it.
  await page.getByRole("link", { name: "Rayuela" }).click();
  const panel = page.getByRole("dialog", { name: "Rayuela", exact: true });
  await expect(panel).toBeVisible();
  const bookUrl = page.url();
  await page.goBack();
  await expect(panel).toBeHidden();
  await expect(page).toHaveURL("/library");
  await page.goto(bookUrl);
  await expect(panel).toBeVisible();

  await choose(panel.getByRole("combobox", { name: 'Estado de lectura de "Rayuela"' }), "Leído");
  const question = page.getByRole("dialog", { name: '¿Qué te pareció "Rayuela"?' });
  await question.getByRole("radio", { name: "4,5 de 5 estrellas" }).check();
  await question.getByRole("textbox", { name: /Por qué esa nota/ }).fill("Se lee en cualquier orden.");
  await question.getByRole("button", { name: "Guardar valoración" }).click();
  await expect(panel.getByRole("radio", { name: "4,5 de 5 estrellas" })).toBeChecked();
  // Rated already, the dialog also offers to take the rating off: its three buttons fit inside.
  await panel.getByRole("button", { name: /comentario/i }).click();
  await question.evaluate((dialog) => Promise.all(dialog.getAnimations().map((animation) => animation.finished)));
  const box = (await question.boundingBox())!;
  for (const name of ["Quitar valoración", "Cancelar", "Guardar valoración"]) {
    const button = (await question.getByRole("button", { name }).boundingBox())!;
    expect(button.x).toBeGreaterThanOrEqual(box.x);
    expect(button.x + button.width).toBeLessThanOrEqual(box.x + box.width);
  }
  await question.getByRole("button", { name: "Cancelar" }).click();
  await panel.getByRole("button", { name: "Cerrar" }).click();

  // Nothing left to read at home nor wanted: a new book, one tap from the wish list.
  const nextRead = page.getByRole("region", { name: "Recomendación" });
  await expect(nextRead.getByRole("heading", { name: "La sombra del viento" })).toBeVisible();
  await nextRead.getByRole("button", { name: "Agregar a biblioteca" }).click();
  await expect(page.getByText("2 libros")).toBeVisible();
  await expect(nextRead.getByText("Está en tus deseados")).toBeVisible();
  await expect(page.getByRole("combobox", { name: 'Posesión de "La sombra del viento"' })).toHaveText("Deseado");
});

test("the library and a book's panel fit on a 320 px screen", async ({ page, isMobile }) => {
  test.skip(!isMobile, "320 px is a mobile width");
  await page.setViewportSize({ width: 320, height: 640 });
  await readerWith(page, [{ title: "Rayuela", author: "Julio Cortázar" }]);
  const { books } = await (await page.request.get("/api/books")).json();
  expect((await page.request.patch(`/api/books/${books[0].id}`, { data: { readingStatus: "read" } })).ok()).toBe(true);
  await page.reload();
  const width = () => page.evaluate(() => document.documentElement.scrollWidth);
  await expect(titles(page)).toHaveCount(1);
  expect(await width()).toBe(320);

  await page.getByRole("link", { name: "Rayuela" }).click();
  const panel = page.getByRole("dialog", { name: "Rayuela", exact: true });
  await panel.evaluate((dialog) => Promise.all(dialog.getAnimations().map((animation) => animation.finished)));
  const lastStar = (await panel.getByRole("radio", { name: "5 de 5 estrellas", exact: true }).boundingBox())!;
  expect(lastStar.x + lastStar.width).toBeLessThanOrEqual(320);
});

test("the landing is for visitors only: a reader goes straight to the library", async ({ page }) => {
  await readerWith(page, []);
  await page.goto("/");
  await expect(page).toHaveURL("/library");
  await expect(page.getByRole("link", { name: "Inicio" })).toHaveCount(0);
});
