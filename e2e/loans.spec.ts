import { expect, test, type Page } from "@playwright/test";

// Better Auth rate-limits sign-up per client IP: every test poses as its own client.
test.beforeEach(async ({ context }) => {
  const octet = () => Math.floor(Math.random() * 254) + 1;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` });
});

test.use({ locale: "es-ES" });

/** Signs up a new reader and adds one book, then opens the library. */
async function readerWithBook(page: Page, title: string) {
  await page.goto("/register");
  await page.getByLabel("Nombre").fill("Lectora");
  await page.getByLabel("Correo electrónico").fill(`reader-${crypto.randomUUID()}@example.com`);
  await page.getByLabel("Contraseña").fill("s3cret-password");
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page).toHaveURL("/library");

  await page.goto("/library/new");
  await page.getByRole("textbox", { name: "Título" }).fill(title);
  await page.getByRole("textbox", { name: "Autor" }).fill("Julio Cortázar");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await page.getByRole("link", { name: "Volver a la biblioteca" }).click();
  await expect(page).toHaveURL("/library");
}

// Next.js keeps recently visited pages mounted but hidden, so the tests find
// controls by role, which skips hidden elements.

test("a reader lends a book from the list, sees it among the loans and marks it returned", async ({ page }) => {
  await readerWithBook(page, "Rayuela");
  const readingStatus = page.getByRole("combobox", { name: "Estado de lectura de «Rayuela»" });
  const ownership = page.getByRole("combobox", { name: "Posesión de «Rayuela»" });

  await readingStatus.selectOption({ label: "Leído" });
  await expect(readingStatus).toHaveValue("read");

  await ownership.selectOption({ label: "Prestado" });
  const dialog = page.getByRole("dialog", { name: "Prestar «Rayuela»" });
  await expect(dialog.getByRole("textbox", { name: "¿A quién?" })).toBeFocused();
  await dialog.getByRole("button", { name: "Prestar" }).click();
  await expect(dialog.getByText("Escribe a quién se lo prestas.")).toBeVisible();
  await dialog.getByRole("textbox", { name: "¿A quién?" }).fill("Ana");
  await dialog.getByRole("button", { name: "Prestar" }).click();

  await expect(dialog).toBeHidden();
  await expect(ownership).toHaveValue("lent");
  await expect(readingStatus).toHaveValue("read");
  await expect(page.getByRole("main").getByText(/^Lo tiene Ana desde el /)).toBeVisible();

  await page.getByRole("link", { name: "Prestados" }).click();
  await expect(page).toHaveURL("/library/loans");
  await expect(page.getByRole("heading", { level: 1, name: "Libros prestados" })).toBeVisible();
  const loan = page.getByRole("article").filter({ hasText: "Rayuela" });
  await expect(loan.getByText(/^Lo tiene Ana desde el /)).toBeVisible();

  await loan.getByRole("button", { name: "Marcar «Rayuela» como devuelto" }).click();
  await expect(page.getByRole("heading", { name: "No tienes libros prestados" })).toBeVisible();

  await page.getByRole("link", { name: "Volver a la biblioteca" }).click();
  await expect(ownership).toHaveValue("owned");
  await expect(readingStatus).toHaveValue("read");
  await expect(page.getByRole("main").getByText(/^Lo tiene Ana/)).toBeHidden();
});

test("a wanted book has no reading status until it enters the library, as pending", async ({ page }) => {
  await readerWithBook(page, "Bestiario");
  const readingStatus = page.getByRole("combobox", { name: "Estado de lectura de «Bestiario»" });
  const ownership = page.getByRole("combobox", { name: "Posesión de «Bestiario»" });
  await readingStatus.selectOption({ label: "Leyendo" });
  await expect(readingStatus).toHaveValue("reading");

  await ownership.selectOption({ label: "Deseado" });
  await expect(readingStatus).toBeHidden();

  await ownership.selectOption({ label: "En mi biblioteca" });
  await expect(readingStatus).toHaveValue("pending");
});

test("a reader corrects who has a lent book and since when", async ({ page }) => {
  await readerWithBook(page, "Final del juego");
  await page.getByRole("combobox", { name: "Posesión de «Final del juego»" }).selectOption({ label: "Prestado" });
  const lend = page.getByRole("dialog", { name: "Prestar «Final del juego»" });
  await lend.getByRole("textbox", { name: "¿A quién?" }).fill("Ana");
  await lend.getByRole("button", { name: "Prestar" }).click();
  await expect(lend).toBeHidden();

  await page.getByRole("button", { name: "Editar el préstamo de «Final del juego»" }).click();
  const edit = page.getByRole("dialog", { name: "Editar el préstamo de «Final del juego»" });
  const to = edit.getByRole("textbox", { name: "¿A quién?" });
  await expect(to).toHaveValue("Ana");
  await to.fill("Ana María");
  await edit.getByLabel("Desde").fill("2026-01-02");
  await edit.getByRole("button", { name: "Guardar" }).click();

  await expect(edit).toBeHidden();
  await expect(page.getByRole("main").getByText("Lo tiene Ana María desde el 2 ene 2026")).toBeVisible();
});

test("a reader adds a book that is already lent, from the form", async ({ page }) => {
  await readerWithBook(page, "Bestiario");
  await page.goto("/library/new");
  await page.getByRole("textbox", { name: "Título" }).fill("Historias de cronopios");
  await page.getByRole("textbox", { name: "Autor" }).fill("Julio Cortázar");
  await page.getByRole("combobox", { name: "Posesión", exact: true }).selectOption({ label: "Prestado" });
  await page.getByRole("combobox", { name: "Estado de lectura", exact: true }).selectOption({ label: "Leído" });
  await page.getByRole("textbox", { name: "¿A quién?" }).fill("Luis");
  await page.getByRole("button", { name: "Guardar" }).click();

  await expect(page.getByRole("heading", { level: 1, name: "Historias de cronopios" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Posesión de «Historias de cronopios»" })).toHaveValue("lent");
  await expect(page.getByRole("combobox", { name: "Estado de lectura de «Historias de cronopios»" })).toHaveValue("read");
  await expect(page.getByRole("main").getByText(/^Lo tiene Luis desde el /)).toBeVisible();
});
