import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";

// Better Auth rate-limits sign-up per client IP: every test poses as its own client.
test.beforeEach(async ({ context }) => {
  const octet = () => Math.floor(Math.random() * 254) + 1;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` });
});

test.use({ locale: "es-ES" });

async function openNewBook(page: Page, title: string) {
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
}

async function chooseFile(page: Page, file: { name: string; mimeType: string; buffer: Buffer }) {
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Elegir imagen" }).click();
  await (await chooser).setFiles(file);
}

/** Whether the image actually loaded (not just has a `src`). */
const loaded = (image: ReturnType<Page["locator"]>) =>
  image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0);

test("a reader uploads a cover, sees it in the library and removes it", async ({ page }) => {
  await openNewBook(page, "Rayuela");
  const article = page.getByRole("article");
  await expect(article.locator("img")).toHaveCount(0);

  const photo = await sharp({ create: { width: 1200, height: 1800, channels: 3, background: "#0e7490" } })
    .jpeg()
    .toBuffer();
  await chooseFile(page, { name: "rayuela.jpg", mimeType: "image/jpeg", buffer: photo });

  const preview = page.getByRole("img", { name: "Vista previa de la nueva portada" });
  await expect(preview).toHaveAttribute("src", /^blob:/);
  await page.getByRole("button", { name: "Guardar portada" }).click();

  await expect(preview).toBeHidden();
  const cover = article.locator('img[src*="/api/covers/"]');
  await expect(cover).toHaveAttribute("src", /\.webp$/);
  await expect.poll(() => loaded(cover)).toBe(true);

  await page.getByRole("link", { name: "Volver a la biblioteca" }).click();
  const card = page.getByRole("main").getByRole("article").filter({ hasText: "Rayuela" });
  await expect(card.locator('img[src*="/api/covers/"]')).toHaveCount(1);

  await card.getByRole("link", { name: "Rayuela" }).click();
  await page.getByRole("button", { name: "Quitar portada" }).click();
  await expect(page.getByRole("article").locator("img")).toHaveCount(0);
});

test("the browser warns about a file that isn't an image before sending it", async ({ page }) => {
  await openNewBook(page, "Bestiario");

  await chooseFile(page, { name: "notas.jpg", mimeType: "image/jpeg", buffer: Buffer.from("no soy una foto") });

  await expect(page.getByRole("main").getByRole("alert")).toContainText("Ese archivo no es una imagen");
  await expect(page.getByRole("button", { name: "Guardar portada" })).toHaveCount(0);
});

test("a reader adds a book with a cover chosen in the form, previewed before saving", async ({ page }) => {
  await page.goto("/register");
  await page.getByLabel("Nombre").fill("Lectora");
  await page.getByLabel("Correo electrónico").fill(`reader-${crypto.randomUUID()}@example.com`);
  await page.getByLabel("Contraseña").fill("s3cret-password");
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page).toHaveURL("/library");

  await page.goto("/library/new");
  await page.getByRole("textbox", { name: "Título" }).fill("Ficciones");
  await page.getByRole("textbox", { name: "Autor" }).fill("Jorge Luis Borges");
  const photo = await sharp({ create: { width: 900, height: 1350, channels: 3, background: "#123f5a" } })
    .png()
    .toBuffer();
  await chooseFile(page, { name: "ficciones.png", mimeType: "image/png", buffer: photo });
  await expect(page.getByRole("img", { name: "Vista previa de la nueva portada" })).toHaveAttribute("src", /^blob:/);
  await page.getByRole("button", { name: "Guardar", exact: true }).click();

  await expect(page.getByRole("heading", { level: 1, name: "Ficciones" })).toBeVisible();
  const cover = page.getByRole("article").locator('img[src*="/api/covers/"]');
  await expect(cover).toHaveAttribute("src", /\.webp$/);
  await expect.poll(() => loaded(cover)).toBe(true);
});
