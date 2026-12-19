"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";

import { categoryCodes, type CategoryCode } from "@/shared/categories";

/** Picks any number of categories, shown as toggleable chips (real checkboxes underneath). */
export function CategoryPicker({
  value,
  onChange,
}: {
  value: readonly CategoryCode[];
  onChange: (codes: CategoryCode[]) => void;
}) {
  const t = useTranslations("BookForm");
  const labels = useTranslations("Categories");

  function toggle(code: CategoryCode, checked: boolean) {
    // Kept in the canonical order, like the BFF returns them.
    onChange(categoryCodes.filter((c) => (c === code ? checked : value.includes(c))));
  }

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-medium">{t("categories")}</legend>
      <p className="text-xs text-muted-foreground">{t("categoriesHint")}</p>
      <div className="mt-1 flex flex-wrap gap-2">
        {categoryCodes.map((code) => (
          <label
            key={code}
            className="relative inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 py-2 text-sm transition-colors has-checked:border-primary has-checked:bg-primary/10 has-checked:text-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
          >
            <input
              type="checkbox"
              // Covers the whole chip, so a tap anywhere on it hits the checkbox itself.
              className="absolute inset-0 size-full cursor-pointer appearance-none rounded-full outline-none"
              checked={value.includes(code)}
              onChange={(event) => toggle(code, event.target.checked)}
            />
            {value.includes(code) && <Check aria-hidden className="size-4 text-primary" />}
            {labels(code)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
