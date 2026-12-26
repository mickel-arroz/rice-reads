import { expect, test, type Page } from "@playwright/test";

import { choose } from "./choose";

// Better Auth rate-limits sign-up per client IP: every test poses as its own client.
test.beforeEach(async ({ context }) => {
  const octet = () => Math.floor(Math.random() * 254) + 1;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` });
});

test.use({ locale: "es-ES" });

// The E2E server recommends with the deterministic mock provider.

async function signUpWithBook(page: Page, title: string, author: string) {
  await page.goto("/register");
  await page.getByLabel("Nombre").fill("Lectora");
  await page.getByLabel("Correo electrónico").fill(`reader-${crypto.randomUUID()}@example.com`);
  await page.getByLabel("Contraseña").fill("s3cret-password");
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page).toHaveURL("/library");

  await page.goto("/library/new");
  await page.getByRole("textbox", { name: "Título" }).fill(title);
  await page.getByRole("textbox", { name: "Autor" }).fill(author);
  await page.getByRole("button", { name: "Guardar" }).click();
  await page.getByRole("dialog", { name: title }).getByRole("button", { name: "Cerrar" }).click();
  await expect(page).toHaveURL("/library");
}

const navigation = (page: Page) => page.getByRole("navigation", { name: "Navegación principal" });

test("a reader without read books is told to mark some; once one is read they accept a recommendation as a wanted book", async ({
  page,
}) => {
  await signUpWithBook(page, "Pedro Páramo", "Juan Rulfo");

  await navigation(page).getByRole("link", { name: "Descubrir" }).click();
  await expect(page).toHaveURL("/recommendations");
  await expect(page.getByRole("heading", { name: "Primero, marca lo que ya leíste" })).toBeVisible();

  await page.getByRole("link", { name: "Ir a mi biblioteca" }).click();
  await expect(page).toHaveURL("/library");
  const readingStatus = page.getByRole("combobox", { name: 'Estado de lectura de "Pedro Páramo"' });
  await choose(readingStatus, "Leído");
  await page.getByRole("dialog", { name: /Pedro Páramo/ }).getByRole("button", { name: "Ahora no" }).click();
  await expect(readingStatus).toHaveText("Leído");

  await navigation(page).getByRole("link", { name: "Descubrir" }).click();
  await expect(page.getByText("A partir del libro que marcaste como leído.")).toBeVisible();
  await page.getByRole("button", { name: "Recomiéndame libros" }).click();

  const recommendation = page.getByRole("article").filter({ hasText: "La sombra del viento" });
  await expect(recommendation.getByText("de Carlos Ruiz Zafón")).toBeVisible();
  await expect(recommendation.getByText(/Barcelona de posguerra/)).toBeVisible();
  // Already in the library, so never recommended.
  await expect(page.getByRole("heading", { name: "Pedro Páramo" })).toBeHidden();

  await recommendation.getByRole("button", { name: 'Añadir "La sombra del viento" a mis libros deseados' }).click();
  const added = recommendation.getByRole("link", { name: '"La sombra del viento" está en tus libros deseados: abrirlo' });
  await expect(added).toBeVisible();

  await added.click();
  const panel = page.getByRole("dialog", { name: "La sombra del viento" });
  await panel.getByRole("button", { name: "Cerrar" }).click();
  await expect(page).toHaveURL("/recommendations");
  await navigation(page).getByRole("link", { name: "Biblioteca" }).click();
  await expect(page.getByRole("combobox", { name: 'Posesión de "La sombra del viento"' })).toHaveText("Deseado");
  await expect(page.getByRole("combobox", { name: 'Estado de lectura de "La sombra del viento"' })).toBeHidden();
});
