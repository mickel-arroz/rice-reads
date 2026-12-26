import { expect, test } from "@playwright/test";

test.use({ locale: "es-ES" });

const MIN_TOUCH_TARGET = 44;

test("the navigation sits at the bottom on mobile and in the header on desktop", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  const viewport = page.viewportSize()!;

  const nav = page.getByRole("navigation", { name: "Navegación principal" });
  await expect(nav).toHaveCount(1);
  const box = (await nav.boundingBox())!;

  if (isMobile) {
    expect(Math.round(box.y + box.height)).toBeGreaterThanOrEqual(viewport.height - 1);
    expect(box.width).toBeGreaterThanOrEqual(viewport.width - 1);
  } else {
    const header = (await page.getByRole("banner").boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(header.y);
    expect(box.y + box.height).toBeLessThanOrEqual(header.y + header.height);
  }
});

test("the current page is marked in the navigation", async ({ page }) => {
  await page.goto("/about");

  await expect(page.getByRole("banner").getByRole("link", { name: "Acerca de" })).toHaveAttribute("aria-current", "page");
  const nav = page.getByRole("navigation", { name: "Navegación principal" });
  await expect(nav.getByRole("link", { name: "Biblioteca" })).not.toHaveAttribute("aria-current");
  await expect(nav.getByRole("link", { name: "Inicio" })).toHaveCount(0);
});

test("navigation links and preference buttons are at least 44 px touch targets", async ({
  page,
}) => {
  await page.goto("/");

  const nav = page.getByRole("navigation", { name: "Navegación principal" });
  const targets = [
    ...(await nav.getByRole("link").all()),
    page.getByRole("banner").getByRole("link", { name: "Acerca de" }),
    page.getByRole("button", { name: "Cambiar entre modo claro y oscuro" }),
    page.getByRole("button", { name: "Cambiar el idioma a English" }),
  ];
  for (const target of targets) {
    const box = (await target.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
    expect(box.width).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
  }
});

for (const path of ["/", "/about", "/login", "/register"]) {
  test(`${path} does not overflow horizontally at 360 px`, async ({ page, isMobile }) => {
    test.skip(!isMobile, "360 px is a mobile width");
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(path);
    await expect(page.locator("main")).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
}
