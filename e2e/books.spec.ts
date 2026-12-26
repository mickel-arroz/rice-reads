import { expect, test, type Page } from "@playwright/test";

// Better Auth rate-limits sign-up per client IP: every test poses as its own client.
test.beforeEach(async ({ context }) => {
  const octet = () => Math.floor(Math.random() * 254) + 1;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` });
});

async function registerAndOpenLibrary(page: Page, labels: { name: string; email: string; password: string; submit: string }) {
  await page.goto("/register");
  await page.getByLabel(labels.name).fill("Lectora");
  await page.getByLabel(labels.email).fill(`reader-${crypto.randomUUID()}@example.com`);
  await page.getByLabel(labels.password).fill("s3cret-password");
  await page.getByRole("button", { name: labels.submit }).click();
  await expect(page).toHaveURL("/library");
}

// Next.js keeps recently visited pages mounted but hidden, so the tests find
// controls by role, which skips hidden elements.

test.describe("in Spanish", () => {
  test.use({ locale: "es-ES" });

  test.beforeEach(async ({ page }) => {
    await registerAndOpenLibrary(page, {
      name: "Nombre",
      email: "Correo electrónico",
      password: "Contraseña",
      submit: "Crear cuenta",
    });
  });

  test("a reader adds a book to an empty library, then edits it", async ({ page }) => {
    const main = page.getByRole("main");
    await expect(main.getByText("Tu biblioteca está vacía")).toBeVisible();

    await main.getByRole("link", { name: "Añadir libro" }).first().click();
    await expect(page).toHaveURL("/library/new");
    await page.getByRole("textbox", { name: "Título" }).fill("Cien años de soledad");
    await page.getByRole("textbox", { name: "Autor" }).fill("Gabriel García Márquez");
    await page.getByRole("button", { name: "Guardar" }).click();

    // The new book opens in the panel, over the library, and the AI writes its summary.
    await expect(page).toHaveURL(/\/library\?book=[0-9a-f-]{36}$/);
    const book = page.getByRole("dialog", { name: "Cien años de soledad" });
    await expect(book.getByText("Gabriel García Márquez")).toBeVisible();
    await expect(book.getByRole("region", { name: "Resumen IA" }).getByText(/qué conservar y qué dejar atrás/)).toBeVisible();

    await book.getByRole("button", { name: "Editar" }).click();
    await expect(page.getByRole("textbox", { name: "Título" })).toHaveValue("Cien años de soledad");
    await page.getByRole("textbox", { name: "Título" }).fill("El otoño del patriarca");
    await page.getByRole("button", { name: "Guardar" }).click();

    await expect(page.getByRole("dialog", { name: "El otoño del patriarca" })).toBeVisible();

    await page.getByRole("button", { name: "Cerrar", exact: true }).click();
    await expect(main.getByRole("link", { name: /El otoño del patriarca/ })).toBeVisible();
  });

  test("the form explains what is missing before saving", async ({ page }) => {
    await page.goto("/library/new");
    await page.getByRole("button", { name: "Guardar" }).click();

    await expect(page.getByText("Escribe el título.")).toBeVisible();
    await expect(page.getByText("Escribe el autor.")).toBeVisible();
    await expect(page).toHaveURL("/library/new");
  });

  test("deleting a book asks for confirmation", async ({ page }) => {
    await page.goto("/library/new");
    await page.getByRole("textbox", { name: "Título" }).fill("Pedro Páramo");
    await page.getByRole("textbox", { name: "Autor" }).fill("Juan Rulfo");
    await page.getByRole("button", { name: "Guardar" }).click();
    await expect(page.getByRole("dialog", { name: "Pedro Páramo" })).toBeVisible();

    await page.getByRole("button", { name: "Borrar" }).click();
    const dialog = page.getByRole("alertdialog");
    await dialog.getByRole("button", { name: "Cancelar" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("dialog", { name: "Pedro Páramo" })).toBeVisible();

    await page.getByRole("button", { name: "Borrar" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Borrar" }).click();

    await expect(page).toHaveURL("/library");
    await expect(page.getByText("Tu biblioteca está vacía")).toBeVisible();
  });
});

test.describe("in English", () => {
  test.use({ locale: "en-US" });

  test("the library and the book form speak English", async ({ page }) => {
    await registerAndOpenLibrary(page, {
      name: "Name",
      email: "Email",
      password: "Password",
      submit: "Sign up",
    });
    await expect(page.getByText("Your library is empty")).toBeVisible();

    await page.getByRole("main").getByRole("link", { name: "Add book" }).first().click();
    await page.getByRole("textbox", { name: "Title" }).fill("Dune");
    await page.getByRole("textbox", { name: "Author" }).fill("Frank Herbert");
    await page.getByRole("button", { name: "Save" }).click();

    const book = page.getByRole("dialog", { name: "Dune" });
    await expect(book.getByRole("region", { name: "AI summary" }).getByText(/what to keep and what to leave behind/)).toBeVisible();
  });
});
