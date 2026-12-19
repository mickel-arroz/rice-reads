// The fixed list of categories: the main subject sections of Thema (EDItEUR),
// stored by code. Their labels live under `Categories` in the message catalogs
// (official Spanish translation). Shared by the backend, the BFF and the forms.

export const categoryCodes = [
  "A", "C", "D", "F", "G", "J", "K", "L", "M", "N",
  "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y",
] as const;

export type CategoryCode = (typeof categoryCodes)[number];

export function isCategoryCode(value: unknown): value is CategoryCode {
  return (categoryCodes as readonly unknown[]).includes(value);
}
