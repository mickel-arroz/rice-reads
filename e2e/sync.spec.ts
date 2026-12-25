import { expect, test, type Page } from "@playwright/test";

test.use({ locale: "es-ES" });

// Better Auth rate-limits sign-up per client IP: every test poses as its own client.
test.beforeEach(async ({ context }) => {
  const octet = () => Math.floor(Math.random() * 254) + 1;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` });
});

// Well under the 30 s poll: a change that shows up this fast was pushed, not polled.
const immediately = { timeout: 5_000 };

async function register(page: Page) {
  await page.goto("/register");
  await page.getByLabel("Nombre").fill("Lectora");
  await page.getByLabel("Correo electrónico").fill(`reader-${crypto.randomUUID()}@example.com`);
  await page.getByLabel("Contraseña").fill("s3cret-password");
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page).toHaveURL("/library");
}

async function addBook(page: Page, title: string) {
  await page.goto("/library/new");
  await page.getByRole("textbox", { name: "Título" }).fill(title);
  await page.getByRole("textbox", { name: "Autor" }).fill("Juan Rulfo");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
}

/** The user switches to another tab or app and comes back to this one. */
async function leaveAndReturn(page: Page) {
  await page.evaluate(() => {
    const setVisibility = (state: DocumentVisibilityState) => {
      Object.defineProperty(document, "visibilityState", { value: state, configurable: true });
      document.dispatchEvent(new Event("visibilitychange", { bubbles: true }));
    };
    setVisibility("hidden");
    setVisibility("visible");
  });
}

test("a book added in one tab appears in another tab of the browser at once", async ({ page, context }) => {
  await register(page);
  const otherTab = await context.newPage();
  await otherTab.goto("/library");
  await expect(otherTab.getByText("Tu biblioteca está vacía")).toBeVisible();

  await addBook(page, "Pedro Páramo");

  await expect(otherTab.getByRole("main").getByRole("link", { name: /Pedro Páramo/ })).toBeVisible(immediately);
});

test("a book edited in one tab changes in another tab of the browser at once", async ({ page, context }) => {
  await register(page);
  await addBook(page, "Pedro Páramo");
  const otherTab = await context.newPage();
  await otherTab.goto(page.url());
  await expect(otherTab.getByRole("heading", { level: 1, name: "Pedro Páramo" })).toBeVisible();

  await page.getByRole("link", { name: "Editar" }).click();
  await page.getByRole("textbox", { name: "Título" }).fill("El llano en llamas");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "El llano en llamas" })).toBeVisible();

  await expect(otherTab.getByRole("heading", { level: 1, name: "El llano en llamas" })).toBeVisible(immediately);
});

test("another device picks up a change when the user returns to it", async ({ page, context, browser }) => {
  await register(page);
  // Another device: its own browser (no shared tabs), signed in to the same account.
  const otherDevice = await browser.newContext({ storageState: await context.storageState(), locale: "es-ES" });
  const otherPage = await otherDevice.newPage();
  await otherPage.goto("/library");
  await expect(otherPage.getByText("Tu biblioteca está vacía")).toBeVisible();

  await addBook(page, "Pedro Páramo");
  // No message reaches another browser: it only learns of the change by asking.
  await expect(otherPage.getByText("Tu biblioteca está vacía")).toBeVisible();

  await leaveAndReturn(otherPage);

  await expect(otherPage.getByRole("main").getByRole("link", { name: /Pedro Páramo/ })).toBeVisible(immediately);
  await otherDevice.close();
});
