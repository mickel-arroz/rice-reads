"use client";

import { useQuery } from "@tanstack/react-query";
import { cn } from "cn";
import { useTranslations } from "next-intl";

import { CheckMark } from "@/components/ui/check-mark";
import { Combobox } from "@/components/ui/combobox";
import type { BookFilters } from "@/shared/book-filters";
import { normalizeText } from "@/shared/text";

import { authorsQuery } from "./book-queries";
import type { ListFacet } from "./filter-facets";

export type SetFilters = (update: (current: BookFilters) => BookFilters) => void;

/**
 * The filter panel, no bigger than a menu: a short checklist per list filter
 * (a facet with no options, like collections before the first one, isn't
 * shown), side by side, and the authors. The list below already follows every
 * change, so there is nothing to confirm: a tap outside closes it.
 */
export function FilterPanel({
  facets,
  filters,
  setFilters,
}: {
  facets: ListFacet[];
  filters: BookFilters;
  setFilters: SetFilters;
}) {
  return (
    <div className="grid grid-cols-2 gap-x-1 gap-y-2 p-2">
      {facets.map(
        (facet) =>
          facet.options.length > 0 && (
            <FacetChecklist
              key={facet.key}
              facet={facet}
              filters={filters}
              onToggle={(value, chosen) => setFilters((current) => facet.toggle(current, value, chosen))}
            />
          ),
      )}
      <AuthorsSelect authors={filters.authors} setFilters={setFilters} />
    </div>
  );
}

function FacetChecklist({
  facet,
  filters,
  onToggle,
}: {
  facet: ListFacet;
  filters: BookFilters;
  onToggle: (value: string, chosen: boolean) => void;
}) {
  const chosen = facet.chosen(filters);
  // The user's own collections can be many: they take the whole width, and scroll past the fourth row.
  const wide = facet.key === "collections";

  return (
    <fieldset className={cn("min-w-0", wide && "col-span-2 border-t pt-2")}>
      <legend className={cn("px-2 pt-1 pb-1 text-xs font-medium text-muted-foreground", wide && "float-left w-full")}>
        {facet.legend}
      </legend>
      <div
        className={cn(
          "clear-both",
          wide && "grid max-h-48 grid-cols-2 gap-x-1 overflow-y-auto overscroll-contain pointer-fine:max-h-36",
        )}
      >
        {facet.options.map(({ value, label }) => (
          <CheckRow key={value} checked={chosen.includes(value)} onChange={(on) => onToggle(value, on)}>
            {label}
          </CheckRow>
        ))}
      </div>
    </fieldset>
  );
}

/** A real checkbox and its name, in a row as slim as a menu's with a mouse and as tall as a finger without one. */
function CheckRow({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: string;
}) {
  return (
    <label className="relative flex min-h-11 min-w-0 items-center gap-2 rounded-lg px-2 text-sm transition-colors hover:bg-muted has-checked:font-medium has-focus-visible:ring-3 has-focus-visible:ring-ring/50 pointer-fine:min-h-8">
      <input
        type="checkbox"
        // Covers the whole row, so a tap anywhere on it hits the checkbox itself.
        className="absolute inset-0 size-full cursor-pointer appearance-none rounded-lg outline-none"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <CheckMark checked={checked} />
      <span className="truncate">{children}</span>
    </label>
  );
}

/** The authors, found by typing part of a name among all those in the library; a book by any of them stays. */
function AuthorsSelect({ authors = [], setFilters }: { authors: string[] | undefined; setFilters: SetFilters }) {
  const t = useTranslations("LibraryFilters");
  const { data: known = [], isFetching } = useQuery(authorsQuery());
  const byKey = new Map(known.map((name) => [normalizeText(name), name]));
  // As the library spells them; one that no book has anymore stays listed, to be able to remove it.
  const chosen = [...new Set(authors.map((name) => byKey.get(normalizeText(name)) ?? name))];
  const options = [...chosen.filter((name) => !byKey.has(normalizeText(name))), ...known];

  return (
    <label className="col-span-2 border-t px-1 pt-3 pb-1">
      <span className="sr-only">{t("author")}</span>
      <Combobox
        className="w-full pointer-fine:h-9"
        options={options}
        loading={isFetching && options.length === 0}
        value={chosen}
        onChange={(names) => setFilters((current) => ({ ...current, authors: names }))}
        placeholder={t("anyAuthor")}
        summary={chosen.length === 1 ? chosen[0] : t("chosenAuthors", { count: chosen.length })}
        emptyText={t("noAuthor")}
        clearLabel={t("clearAuthor")}
        openLabel={t("showAuthors")}
      />
    </label>
  );
}
