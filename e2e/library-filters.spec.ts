import { expect, test, type Page } from "@playwright/test";

// Better Auth rate-limits sign-up per client IP: every test poses as its own client.
test.beforeEach(async ({ context }) => {
  const octet = () => Math.floor(Math.random() * 254) + 1;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` });
});

test.use({ locale: "es-ES" });
test.skip(({ isMobile }) => !isMobile, "Filtering is tested on the phone profiles.");

/** Signs up a new reader with a few books (added through the BFF) and opens the library. */
async function readerWithBooks(page: Page) {
  await page.goto("/register");
  await page.getByLabel("Nombre").fill("Lectora");
  await page.getByLabel("Correo electrónico").fill(`reader-${crypto.randomUUID()}@example.com`);
  await page.getByLabel("Contraseña").fill("s3cret-password");
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page).toHaveURL("/library");

  const books = [
    { title: "Cien años de soledad", author: "Gabriel García Márquez", readingStatus: "read" },
    { title: "Rayuela", author: "Julio Cortázar", readingStatus: "reading" },
    { title: "Historias de cronopios", author: "Julio Cortázar", readingStatus: "read" },
    { title: "Ébano", author: "Ryszard Kapuściński", readingStatus: "read" },
  ];
  for (const book of books) {
    const response = await page.request.post("/api/books", { data: book });
    expect(response.status()).toBe(201);
  }
  await page.reload();
  await expect(page.getByRole("status").filter({ hasText: "4 libros" })).toBeVisible();
}

function titles(page: Page) {
  return page.getByRole("main").getByRole("heading", { level: 2 });
}

test("a reader searches, combines filters, sorts and clears everything from the phone", async ({ page }) => {
  await readerWithBooks(page);
  const main = page.getByRole("main");

  // Accent-insensitive search on title and author.
  await main.getByRole("searchbox", { name: "Buscar en tu biblioteca" }).fill("garcia marquez");
  await expect(titles(page)).toHaveText(["Cien años de soledad"]);
  await expect(page).toHaveURL(/q=garcia\+marquez/);
  await main.getByRole("searchbox", { name: "Buscar en tu biblioteca" }).fill("");
  await expect(titles(page)).toHaveCount(4);

  // Books read and at home, in the filters that drop down from the bar.
  await main.getByRole("button", { name: "Filtros" }).click();
  const panel = page.getByRole("dialog", { name: "Filtros de la biblioteca" });
  await panel.getByRole("group", { name: "Estado de lectura" }).getByRole("checkbox", { name: "Leído" }).check();
  await panel.getByRole("checkbox", { name: "En mi biblioteca" }).check();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(titles(page)).toHaveText(["Ébano", "Historias de cronopios", "Cien años de soledad"]);
  await expect(main.getByRole("button", { name: /Filtros, 2 activos/ })).toBeVisible();

  // Sorted by title, and the filters survive a reload because they live in the URL.
  await main.getByRole("button", { name: /^Ordenar/ }).click();
  await page.getByRole("menuitemradio", { name: "Título" }).click();
  await page.getByRole("menuitemradio", { name: "Z-A" }).click();
  await expect(titles(page)).toHaveText(["Historias de cronopios", "Ébano", "Cien años de soledad"]);
  await main.getByRole("button", { name: /^Ordenar/ }).click();
  await page.getByRole("menuitemradio", { name: "A-Z" }).click();
  await expect(titles(page)).toHaveText(["Cien años de soledad", "Ébano", "Historias de cronopios"]);
  await page.reload();
  await expect(titles(page)).toHaveText(["Cien años de soledad", "Ébano", "Historias de cronopios"]);

  // Two authors on top of the rest, from the same open list; then remove one filter from its tag.
  await main.getByRole("button", { name: /^Filtros/ }).click();
  await panel.getByRole("combobox", { name: "Autores" }).fill("cortazar");
  await expect(page.getByRole("option")).toHaveText(["Julio Cortázar"]);
  await page.getByRole("option", { name: "Julio Cortázar" }).click();
  await panel.getByRole("combobox", { name: "Autores" }).fill("garcia");
  await page.getByRole("option", { name: "Gabriel García Márquez" }).click();
  // One for the list (the page behind it can't be reached while it is open), another for the panel.
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(titles(page)).toHaveText(["Cien años de soledad", "Historias de cronopios"]);
  await main.getByRole("button", { name: "Quitar filtro: Gabriel García Márquez" }).click();
  await expect(titles(page)).toHaveText(["Historias de cronopios"]);
  await main.getByRole("button", { name: "Quitar filtro: Leído" }).click();
  await expect(titles(page)).toHaveText(["Historias de cronopios", "Rayuela"]);

  // No results has its own empty state, and clears in one tap.
  await main.getByRole("searchbox", { name: "Buscar en tu biblioteca" }).fill("quijote");
  await expect(main.getByRole("heading", { name: "Ningún libro coincide" })).toBeVisible();
  await main.getByRole("button", { name: "Quitar filtros y búsqueda" }).click();
  await expect(titles(page)).toHaveCount(4);
  await expect(main.getByRole("searchbox", { name: "Buscar en tu biblioteca" })).toHaveValue("");
  await expect(main.getByRole("list", { name: "Filtros activos" })).toBeHidden();
  // The order is kept: it isn't a filter.
  await expect(titles(page).first()).toHaveText("Cien años de soledad");
});
