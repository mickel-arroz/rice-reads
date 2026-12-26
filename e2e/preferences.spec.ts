import { expect, test } from "@playwright/test";

test.describe("theme", () => {
  test("starts dark when the system prefers dark", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/");

    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  });

  test("starts light when the system prefers light", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");

    await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
  });

  test("the browser's own colour follows the theme chosen in the app", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    const colour = page.locator('meta[name="theme-color"]');
    await expect(colour).toHaveCount(1);
    await expect(colour).toHaveAttribute("content", "#d9cbb8");

    await page.getByRole("button", { name: /modo claro y oscuro|light and dark mode/ }).click();
    await expect(colour).toHaveAttribute("content", "#100f0f");
  });

  test("the toggle switches light and dark and the choice survives a reload", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    const html = page.locator("html");
    const toggle = page.getByRole("button", { name: /modo claro y oscuro|light and dark mode/ });

    await toggle.click();
    await expect(html).toHaveClass(/\bdark\b/);

    await page.reload();
    await expect(html).toHaveClass(/\bdark\b/);

    await toggle.click();
    await expect(html).not.toHaveClass(/\bdark\b/);

    // The saved choice wins over the system preference.
    await page.emulateMedia({ colorScheme: "dark" });
    await page.reload();
    await expect(html).not.toHaveClass(/\bdark\b/);
  });
});

test.describe("language", () => {
  test.describe("with a Spanish browser", () => {
    test.use({ locale: "es-ES" });

    test("starts in Spanish", async ({ page }) => {
      await page.goto("/");

      await expect(page.locator("html")).toHaveAttribute("lang", "es");
      await expect(page.getByRole("link", { name: "Entrar" })).toBeVisible();
    });

    test("the switcher changes every text to English and the choice survives a reload", async ({
      page,
    }) => {
      await page.goto("/about");

      await page.getByRole("button", { name: "Cambiar el idioma a English" }).click();

      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await expect(page.getByRole("heading", { level: 1, name: "About Rice Reads" })).toBeVisible();
      const nav = page.getByRole("navigation", { name: "Main navigation" });
      await expect(nav.getByRole("link", { name: "Library" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Toggle light and dark mode" })).toBeVisible();

      await page.reload();
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await expect(page.getByRole("heading", { level: 1, name: "About Rice Reads" })).toBeVisible();

      await page.getByRole("button", { name: "Change the language to Español" }).click();
      await expect(
        page.getByRole("heading", { level: 1, name: "Acerca de Rice Reads" }),
      ).toBeVisible();
    });
  });

  test.describe("with an English browser", () => {
    test.use({ locale: "en-US" });

    test("starts in English", async ({ page }) => {
      await page.goto("/");

      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();
    });
  });

  test.describe("with a browser in an unsupported language", () => {
    test.use({ locale: "fr-FR" });

    test("starts in Spanish", async ({ page }) => {
      await page.goto("/");

      await expect(page.locator("html")).toHaveAttribute("lang", "es");
    });
  });
});
