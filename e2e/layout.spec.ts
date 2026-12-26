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

test("the header fits on a 320 px screen", async ({ page, isMobile }) => {
  test.skip(!isMobile, "320 px is a mobile width");
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/about");
  await expect(page.locator("main")).toBeVisible();
  const { scroll, client } = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(scroll).toBe(client);
});

test("each page says its own name in the tab", async ({ page }) => {
  for (const [path, title] of [
    ["/", "Rice Reads"],
    ["/about", "Acerca de · Rice Reads"],
    ["/login", "Entrar · Rice Reads"],
    ["/register", "Crear cuenta · Rice Reads"],
  ]) {
    await page.goto(path);
    await expect(page).toHaveTitle(title);
  }
});

test("an address that doesn't exist answers 404 inside the app's frame", async ({ page }) => {
  const response = await page.goto("/no-existe/tampoco");

  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "Esta página no existe" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Navegación principal" })).toBeVisible();
  await page.getByRole("link", { name: "Volver al inicio" }).click();
  await expect(page).toHaveURL("/");
});

test("the falling leaves can be stopped or hidden, and stay so after a reload", async ({ page }) => {
  await page.goto("/about");
  const sky = page.locator("[data-leaves]");
  const state = () => page.locator(".leaf").first().evaluate((leaf) => getComputedStyle(leaf).animationPlayState);
  // By its label: the radio itself is only for screen readers and the keyboard.
  const pick = async (option: string) => {
    await page.getByRole("group", { name: "Hojas de otoño" }).getByText(option).click();
    await expect(page.getByRole("radio", { name: option })).toBeChecked();
  };
  await expect(sky).toHaveAttribute("data-leaves", "falling");
  expect(await state()).toBe("running");

  await pick("Paradas");
  await expect(sky).toHaveAttribute("data-leaves", "still");
  expect(await state()).toBe("paused");
  await page.reload();
  await expect(sky).toHaveAttribute("data-leaves", "still");

  await pick("Ocultas");
  await expect(sky).toHaveCount(0);
  await page.goto("/login");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(sky).toHaveCount(0);

  await page.goto("/about");
  await pick("Animadas");
  await expect(sky).toHaveAttribute("data-leaves", "falling");
});

test("every page is as wide as the header's content", async ({ page, isMobile }) => {
  test.skip(isMobile, "on a phone they all fill the screen");
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of ["/", "/about", "/~offline", "/no-existe"]) {
    await page.goto(path);
    const box = (await page.locator("main > *").first().boundingBox())!;
    expect(Math.round(box.width)).toBe(1216);
  }
});
