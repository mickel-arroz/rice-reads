import { expect, test } from "@playwright/test";

test.use({ locale: "es-ES" });

test("the landing explains Rice Reads and has a single way in", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("Rice Reads");
  await expect(page.getByRole("heading", { level: 1, name: "Rice Reads" })).toBeVisible();
  await expect(page.getByText(/Rice Reads es tu biblioteca personal/)).toBeVisible();

  await expect(page.getByRole("main").getByRole("link")).toHaveCount(1);
  await page.getByRole("link", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL("/login");
  await expect(page.getByRole("heading", { level: 1, name: "Entrar" })).toBeVisible();

  // A new reader creates the account from there.
  await page.getByRole("link", { name: /cuenta/i }).click();
  await expect(page).toHaveURL("/register");
});

test("the About page is reachable from the header and links to the author", async ({
  page,
}) => {
  await page.goto("/");

  await page
    .getByRole("banner")
    .getByRole("link", { name: "Acerca de" })
    .click();

  await expect(page).toHaveURL("/about");
  await expect(page.getByRole("heading", { level: 1, name: "Acerca de Rice Reads" })).toBeVisible();
  await expect(page.getByText(/Soy Mickel Arroz/)).toBeVisible();
  await expect(page.getByRole("link", { name: /^GitHub/ })).toHaveAttribute(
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
