import { expect, test, type Page } from "@playwright/test";

// Better Auth rate-limits sign-up per client IP: every test poses as its own client.
test.beforeEach(async ({ context }) => {
  const octet = () => Math.floor(Math.random() * 254) + 1;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` });
});

test.use({ locale: "es-ES" });

/** Signs up a new reader with two books (added through the BFF) and opens the library. */
async function readerWithBooks(page: Page) {
  await page.goto("/register");
  await page.getByLabel("Nombre").fill("Lectora");
  await page.getByLabel("Correo electrónico").fill(`reader-${crypto.randomUUID()}@example.com`);
  await page.getByLabel("Contraseña").fill("s3cret-password");
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page).toHaveURL("/library");

  for (const book of [
    { title: "Rayuela", author: "Julio Cortázar" },
    { title: "Ficciones", author: "Jorge Luis Borges" },
  ]) {
    expect((await page.request.post("/api/books", { data: book })).status()).toBe(201);
  }
  await page.reload();
  await expect(page.getByRole("main").getByRole("heading", { level: 2 })).toHaveCount(2);
}

// Next.js keeps recently visited pages mounted but hidden, so the tests find
// controls by role, which skips hidden elements.

test("a reader creates a collection, adds a book to it and filters the library by it", async ({ page }) => {
  await readerWithBooks(page);

  // Create the collection: it starts empty.
  await page.getByRole("link", { name: "Colecciones" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Colecciones" })).toBeVisible();
  await page.getByRole("textbox", { name: "Nueva colección" }).fill("Para el verano");
  await page.getByRole("button", { name: "Crear" }).click();
  const collection = page.getByRole("link", { name: /Para el verano/ });
  await expect(collection).toContainText("Sin libros todavía");

  // The same name again is refused.
  await page.getByRole("textbox", { name: "Nueva colección" }).fill("para el verano");
  await page.getByRole("button", { name: "Crear" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Ya tienes una colección con ese nombre.");

  // Add a book to it from the book's page.
  await page.goto("/library");
  await page.getByRole("link", { name: "Rayuela" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Rayuela" })).toBeVisible();
  const chip = page.getByRole("checkbox", { name: "Para el verano" });
  const saved = page.waitForResponse((response) => response.request().method() === "PUT" && response.ok());
  await chip.check();
  await expect(chip).toBeChecked();
  await saved;

  // The collection counts it, and opening it filters the library.
  await page.goto("/library/collections");
  await expect(collection).toContainText("1 libro");
  await collection.click();
  await expect(page).toHaveURL(/\/library\?collection=/);
  await expect(page.getByRole("main").getByRole("heading", { level: 2 })).toHaveText(["Rayuela"]);
  await expect(page.getByRole("button", { name: "Quitar filtro: Para el verano" })).toBeVisible();

  // Deleting the collection keeps its book.
  await page.goto("/library/collections");
  await page.getByRole("button", { name: "Borrar «Para el verano»" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Borrar colección" }).click();
  await expect(page.getByRole("heading", { name: "Aún no tienes colecciones" })).toBeVisible();
  await page.goto("/library");
  await expect(page.getByRole("main").getByRole("heading", { level: 2 })).toHaveCount(2);
});
