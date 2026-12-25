"use client";

import { X } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import type { BookFilters } from "@/shared/book-filters";

import type { ListFacet } from "./filter-facets";
import type { SetFilters } from "./filter-panel";

/** The active filters as tags that remove themselves on tap, plus "clear all". */
export function ActiveFilters({
  facets,
  filters,
  setFilters,
  onClearAll,
}: {
  facets: ListFacet[];
  filters: BookFilters;
  setFilters: SetFilters;
  onClearAll: () => void;
}) {
  const t = useTranslations("LibraryFilters");

  const tags = [
    ...facets.flatMap((facet) =>
      facet.chosen(filters).map((value) => ({
        key: `${facet.key}-${value}`,
        label: facet.labelOf(value),
        remove: () => setFilters((current) => facet.toggle(current, value, false)),
      })),
    ),
    ...(filters.author
      ? [{ key: "author", label: filters.author, remove: () => setFilters((current) => ({ ...current, author: undefined })) }]
      : []),
  ];

  if (tags.length === 0 && !filters.q) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {tags.length > 0 && (
        <ul aria-label={t("active")} className="contents">
          {tags.map(({ key, label, remove }) => (
            <li key={key}>
              <button
                type="button"
                onClick={remove}
                aria-label={t("remove", { filter: label })}
                className="inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full bg-accent py-1.5 pr-2.5 pl-3.5 text-sm font-medium text-accent-foreground transition-colors outline-none hover:bg-accent/70 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span className="truncate">{label}</span>
                <X aria-hidden className="size-4 shrink-0" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Button variant="ghost" size="touch" className="px-3 text-primary" onClick={onClearAll}>
        {t("clearAll")}
      </Button>
    </div>
  );
}
