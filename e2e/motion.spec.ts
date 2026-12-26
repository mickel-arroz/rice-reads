import { expect, test, type Page } from "@playwright/test";

// Better Auth rate-limits sign-up per client IP: every test poses as its own client.
test.beforeEach(async ({ context }) => {
  const octet = () => Math.floor(Math.random() * 254) + 1;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` });
});

test.use({ locale: "es-ES" });

async function readerWithBooks(page: Page) {
  await page.goto("/register");
  await page.getByLabel("Nombre").fill("Lectora");
  await page.getByLabel("Correo electrónico").fill(`motion-${crypto.randomUUID()}@example.com`);
  await page.getByLabel("Contraseña").fill("s3cret-password");
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page).toHaveURL("/library");
  for (const title of ["Momo", "Rayuela"]) {
    const response = await page.request.post("/api/books", { data: { title, author: "Autora" } });
    expect(response.status()).toBe(201);
  }
  // Counts the covers that fly from now on, however briefly.
  await page.addInitScript(() => {
    const flights = window as unknown as { flights: number };
    flights.flights = 0;
    new MutationObserver((changes) => {
      for (const change of changes)
        for (const node of change.addedNodes) if (node instanceof HTMLElement && "bookFlight" in node.dataset) flights.flights++;
    }).observe(document, { childList: true, subtree: true });
  });
  await page.reload();
}

const flights = (page: Page) => page.evaluate(() => (window as unknown as { flights: number }).flights);
const flying = (page: Page) => page.locator("[data-book-flight]");

test("a book's cover flies to its panel and back, and nothing is left behind", async ({ page }) => {
  await readerWithBooks(page);
  const panel = page.getByRole("dialog", { name: "Momo" });

  await page.getByRole("link", { name: "Momo" }).click();
  await expect(panel).toBeVisible();
  await expect.poll(() => flights(page)).toBe(1);
  await expect(flying(page)).toHaveCount(0);
  await expect(panel.locator("[data-book-cover]")).toHaveCSS("visibility", "visible");

  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect.poll(() => flights(page)).toBe(2);
  await expect(flying(page)).toHaveCount(0);

  // Closed while it still flies.
  await page.getByRole("link", { name: "Momo" }).click();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(flying(page)).toHaveCount(0);
  await page.getByRole("link", { name: "Momo" }).click();
  await expect(panel.locator("[data-book-cover]")).toHaveCSS("visibility", "visible");
});

test("with less motion the panel opens without any flight", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await readerWithBooks(page);
  await page.getByRole("link", { name: "Momo" }).click();
  await expect(page.getByRole("dialog", { name: "Momo" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Momo" })).toBeHidden();
  expect(await flights(page)).toBe(0);
});
