import type { Locator } from "@playwright/test";

/** Opens a drop-down (`Select`) and picks the option with this name. */
export async function choose(select: Locator, option: string) {
  await select.click();
  await select.page().getByRole("option", { name: option, exact: true }).click();
}
