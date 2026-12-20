import { useTranslations } from "next-intl";

import type { CategoryCode } from "@/shared/categories";

/** A book's categories as small, translated badges. */
export function CategoryList({ codes }: { codes: readonly CategoryCode[] }) {
  const labels = useTranslations("Categories");
  if (codes.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {codes.map((code) => (
        <li key={code} className="rounded-full bg-accent px-2.5 py-1 text-xs leading-none font-medium text-accent-foreground">
          {labels(code)}
        </li>
      ))}
    </ul>
  );
}
