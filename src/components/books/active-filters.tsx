"use client";

import { X } from "lucide-react";
import { useTranslations } from "next-intl";

import type { BookFilters } from "@/shared/book-filters";

import type { ListFacet } from "./filter-facets";
import type { SetFilters } from "./filter-panel";

/** Slim to the eye, but a tap lands on it from a bit above and below too (as far as the next row). */
const slimClass =
  "relative inline-flex h-7 max-w-full cursor-pointer items-center text-[0.8125rem] font-medium transition-colors outline-none after:absolute after:inset-x-0 after:-inset-y-1 focus-visible:ring-3 focus-visible:ring-ring/50";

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
    ...(filters.authors ?? []).map((author) => ({
      key: `author-${author}`,
      label: author,
      remove: () =>
        setFilters((current) => ({ ...current, authors: current.authors?.filter((other) => other !== author) })),
    })),
  ];

  if (tags.length === 0 && !filters.q) return null;

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-2">
      {tags.length > 0 && (
        <ul aria-label={t("active")} className="contents">
          {tags.map(({ key, label, remove }) => (
            <li key={key} className="flex max-w-full animate-in fade-in zoom-in-90 duration-200 ease-page">
              <button
                type="button"
                onClick={remove}
                aria-label={t("remove", { filter: label })}
                className={`${slimClass} gap-1 rounded-full bg-accent pr-2 pl-2.5 text-accent-foreground hover:bg-accent/70`}
              >
                <span className="truncate">{label}</span>
                <X aria-hidden className="size-3.5 shrink-0 opacity-70" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" onClick={onClearAll} className={`${slimClass} rounded-md px-1.5 text-primary hover:underline`}>
        {t("clearAll")}
      </button>
    </div>
  );
}
