import { expect, test } from "@playwright/test";

test.use({ locale: "es-ES" });

test("the landing explains Rice Reads and leads to sign up and log in", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("Rice Reads");
  await expect(page.getByRole("heading", { level: 1, name: "Rice Reads" })).toBeVisible();
  await expect(page.getByText(/Rice Reads es tu biblioteca personal/)).toBeVisible();

  await page.getByRole("link", { name: "Crear cuenta" }).click();
  await expect(page).toHaveURL("/register");
  await expect(page.getByRole("heading", { level: 1, name: "Crear cuenta" })).toBeVisible();

  await page.goto("/");
  await page.getByRole("link", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL("/login");
  await expect(page.getByRole("heading", { level: 1, name: "Entrar" })).toBeVisible();
});

test("the About page is reachable from the navigation and links to the author", async ({
  page,
}) => {
  await page.goto("/");

  await page
    .getByRole("navigation", { name: "Navegación principal" })
    .getByRole("link", { name: "Acerca de" })
    .click();

  await expect(page).toHaveURL("/about");
  await expect(page.getByRole("heading", { level: 1, name: "Acerca de Rice Reads" })).toBeVisible();
  await expect(page.getByText(/Soy Mickel Arroz/)).toBeVisible();
  await expect(page.getByRole("link", { name: "GitHub" })).toHaveAttribute(
    "href",
    "https://github.com/mickel-arroz",
  );
  await expect(page.getByRole("link", { name: "LinkedIn" })).toHaveAttribute(
    "href",
    "https://www.linkedin.com/in/mickel-arroz",
  );
  await expect(page.getByRole("link", { name: "Portafolio" })).toHaveAttribute(
    "href",
    "https://portfolio-mickel-arroz.vercel.app/",
  );
});
