import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";

// The service worker only runs in a production build (`CI=1 pnpm test:e2e`),
// and Playwright drives service workers in Chromium only.
test.skip(!process.env.CI, "the service worker is registered only in production builds");
test.skip(({ browserName }) => browserName !== "chromium", "service workers are tested in Chromium");

// Better Auth rate-limits sign-up per client IP: every test poses as its own client.
test.beforeEach(async ({ context }) => {
  const octet = () => Math.floor(Math.random() * 254) + 1;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` });
});

test.use({ locale: "es-ES" });

/** Waits until the service worker is active and controls the page. */
async function waitForServiceWorker(page: Page) {
  await page.evaluate(() => navigator.serviceWorker.ready);
  if (!(await page.evaluate(() => Boolean(navigator.serviceWorker.controller)))) await page.reload();
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
}

/** Whether the library (`pages`) or the open book (`detail`), as TanStack Query saved them in IndexedDB, mention `text`. */
const savedOnDevice = (page: Page, kind: "pages" | "detail", text: string) =>
  page.evaluate(
    ([kind, text]) =>
      new Promise<boolean>((resolve) => {
        const open = indexedDB.open("keyval-store");
        open.onsuccess = () => {
          const get = open.result.transaction("keyval").objectStore("keyval").get("rice-reads-query-cache");
          get.onsuccess = () => {
            const saved = JSON.parse(get.result ?? "null") as { clientState: { queries: { queryKey: unknown[] }[] } } | null;
            const queries = saved?.clientState.queries.filter(({ queryKey }) => queryKey[1] === kind) ?? [];
            resolve(JSON.stringify(queries).includes(text));
          };
          get.onerror = () => resolve(false);
        };
        open.onerror = () => resolve(false);
      }),
    [kind, text],
  );

/** Whether the image actually loaded (not just has a `src`). */
const loaded = (image: ReturnType<Page["locator"]>) =>
  image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0);

test("the app is installable: a manifest with icons and a service worker", async ({ page, request }) => {
  const response = await request.get("/manifest.webmanifest");
  expect(response.ok()).toBe(true);
  const manifest = await response.json();
  expect(manifest).toMatchObject({
    name: "Rice Reads",
    start_url: "/library",
    display: "standalone",
    theme_color: "#100f0f",
  });
  const icons = manifest.icons as { src: string; sizes: string; purpose: string }[];
  expect(icons.map((icon) => icon.sizes)).toEqual(expect.arrayContaining(["192x192", "512x512"]));
  expect(icons.some((icon) => icon.purpose === "maskable")).toBe(true);
  for (const icon of icons) {
    const image = await request.get(icon.src);
    expect(image.headers()["content-type"]).toBe("image/png");
  }

  await page.goto("/");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/manifest.webmanifest");
  const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
  expect(new URL(scope).pathname).toBe("/");
  await expect
    .poll(() => page.evaluate(async () => (await navigator.serviceWorker.ready).active?.state))
    .toBe("activated");
});

test("offline, the reader browses what was loaded, with every edit disabled", async ({ page, context }) => {
  await page.goto("/register");
  await page.getByLabel("Nombre").fill("Lectora");
  await page.getByLabel("Correo electrónico").fill(`reader-${crypto.randomUUID()}@example.com`);
  await page.getByLabel("Contraseña").fill("s3cret-password");
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page).toHaveURL("/library");
  await waitForServiceWorker(page);

  // A book with a Portada, seen once online (its page, the library and the image).
  await page.goto("/library/new");
  await page.getByRole("textbox", { name: "Título" }).fill("Rayuela");
  await page.getByRole("textbox", { name: "Autor" }).fill("Julio Cortázar");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByRole("dialog", { name: "Rayuela" })).toBeVisible();
  const photo = await sharp({ create: { width: 600, height: 900, channels: 3, background: "#0e7490" } })
    .jpeg()
    .toBuffer();
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Elegir imagen" }).click();
  await (await chooser).setFiles({ name: "rayuela.jpg", mimeType: "image/jpeg", buffer: photo });
  await page.getByRole("button", { name: "Guardar portada" }).click();
  await expect(page.getByRole("dialog").locator('img[src*="/api/covers/"]')).toHaveCount(1);
  const bookUrl = page.url();
  await page.goto(bookUrl);
  await expect.poll(() => loaded(page.getByRole("dialog").locator("img"))).toBe(true);
  // Saving is throttled: leaving the page any sooner would lose the book.
  await expect.poll(() => savedOnDevice(page, "detail", "/api/covers/")).toBe(true);
  await page.goto("/library");
  const card = page.getByRole("main").getByRole("article").filter({ hasText: "Rayuela" });
  await expect.poll(() => loaded(card.locator("img"))).toBe(true);
  await expect.poll(() => savedOnDevice(page, "pages", "/api/covers/")).toBe(true);

  await context.setOffline(true);

  // The library opens from the device, with its cover, read-only.
  await page.reload();
  await expect(page.getByRole("status").filter({ hasText: "Sin conexión" })).toBeVisible();
  await expect.poll(() => loaded(card.locator("img"))).toBe(true);
  const addBook = page.getByRole("main").getByRole("link", { name: "Añadir libro" });
  await expect(addBook).toHaveAttribute("aria-disabled", "true");
  await expect(addBook).not.toHaveAttribute("href");
  await expect(page.getByRole("button", { name: "Cerrar sesión" })).toBeDisabled();

  // So does the book.
  await page.goto(bookUrl);
  await expect(page.getByRole("dialog", { name: "Rayuela" })).toBeVisible();
  await expect.poll(() => loaded(page.getByRole("dialog").locator("img"))).toBe(true);
  await expect(page.getByRole("button", { name: "Editar" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Borrar" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Elegir imagen" })).toBeDisabled();
  await expect(page.getByRole("combobox", { name: 'Posesión de "Rayuela"' })).toBeDisabled();

  // A page never visited shows the offline page.
  await page.goto("/library/loans");
  await expect(page.getByRole("heading", { level: 1, name: "Esta página no está guardada en este dispositivo" })).toBeVisible();

  // Back online, the notice goes and the library is fetched again.
  await page.goto("/library");
  await expect(card).toBeVisible();
  const refetch = page.waitForResponse((response) => new URL(response.url()).pathname === "/api/books" && response.ok());
  await context.setOffline(false);
  await refetch;
  await expect(page.getByRole("status").filter({ hasText: "Conexión recuperada" })).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: /Sin conexión|Conexión recuperada/ })).toHaveCount(0, {
    timeout: 10_000,
  });
  await expect(addBook).toHaveAttribute("href", "/library/new");
});
