import { expect, test, type Page } from "@playwright/test";

test.use({ locale: "es-ES" });

// Better Auth rate-limits sign-up and sign-in per client IP (in production, which
// is what CI tests). Every test poses as its own client so parallel tests don't
// share a bucket.
test.beforeEach(async ({ context }) => {
  const octet = () => Math.floor(Math.random() * 254) + 1;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` });
});

const password = "s3cret-password";

function uniqueEmail() {
  return `reader-${crypto.randomUUID()}@example.com`;
}

async function register(page: Page, { name, email }: { name: string; email: string }) {
  await page.goto("/register");
  await page.getByLabel("Nombre").fill(name);
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Crear cuenta" }).click();
}

async function logIn(page: Page, { email, password }: { email: string; password: string }) {
  await page.goto("/login");
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
}

// By role: while the page streams in, Next.js also keeps a hidden copy of it.
const greeting = (page: Page) => page.getByRole("paragraph").filter({ hasText: "Hola, Ada" });

test("a private page sends a visitor without a session to the login", async ({ page }) => {
  await page.goto("/library");

  await expect(page).toHaveURL("/login");
  await expect(page.getByRole("heading", { level: 1, name: "Entrar" })).toBeVisible();
});

test("a visitor registers, stays signed in across visits, logs out and logs back in", async ({
  page,
  context,
}) => {
  const email = uniqueEmail();

  await register(page, { name: "Ada", email });
  await expect(page).toHaveURL("/library");
  await expect(greeting(page)).toBeVisible();

  // Closing and reopening the app: a new tab of the same browser profile.
  const reopened = await context.newPage();
  await reopened.goto("/library");
  await expect(greeting(reopened)).toBeVisible();
  await reopened.close();

  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page.getByText("Sesión cerrada.")).toBeVisible();
  await expect(page).toHaveURL("/");
  await page.goto("/library");
  await expect(page).toHaveURL("/login");

  await logIn(page, { email, password });
  await expect(page).toHaveURL("/library");
  await expect(greeting(page)).toBeVisible();
});

test("wrong credentials show a clear, translated error", async ({ page }) => {
  const email = uniqueEmail();
  await register(page, { name: "Grace", email });
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL("/");

  await logIn(page, { email, password: "not-my-password" });

  await expect(page.getByRole("main").getByRole("alert")).toHaveText("El correo o la contraseña no son correctos.");
  await expect(page).toHaveURL("/login");
});

test("registering with an email already in use explains it", async ({ page, context }) => {
  const email = uniqueEmail();
  await register(page, { name: "Linus", email });
  await expect(page).toHaveURL("/library");
  await context.clearCookies();

  await register(page, { name: "Linus again", email });

  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Ya existe una cuenta con ese correo.");
});
