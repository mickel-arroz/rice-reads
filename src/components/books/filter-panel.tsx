"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Chip, ChipGroup } from "@/components/ui/chip";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { BookFilters } from "@/shared/book-filters";
import { normalizeText } from "@/shared/text";

import { authorsQuery } from "./book-queries";
import type { ListFacet } from "./filter-facets";

export type SetFilters = (update: (current: BookFilters) => BookFilters) => void;

/**
 * The filter panel: a chip group per list filter (a facet with no options,
 * like collections before the first one, isn't shown) and the author. The
 * list below already follows every change; "done" just closes the panel.
 */
export function FilterPanel({
  facets,
  filters,
  setFilters,
  onDone,
}: {
  facets: ListFacet[];
  filters: BookFilters;
  setFilters: SetFilters;
  onDone: () => void;
}) {
  const t = useTranslations("LibraryFilters");

  return (
    <div className="flex flex-col gap-5 p-4 sm:p-5">
        {facets.map(
          (facet) =>
            facet.options.length > 0 && (
              <FacetChips
                key={facet.key}
                facet={facet}
                filters={filters}
                onToggle={(value, chosen) => setFilters((current) => facet.toggle(current, value, chosen))}
              />
            ),
        )}
        <AuthorSelect author={filters.author} setFilters={setFilters} />
        <Button size="touch" className="self-stretch sm:self-end" onClick={onDone}>
          {t("done")}
        </Button>
    </div>
  );
}

function FacetChips({
  facet,
  filters,
  onToggle,
}: {
  facet: ListFacet;
  filters: BookFilters;
  onToggle: (value: string, chosen: boolean) => void;
}) {
  const chosen = facet.chosen(filters);

  return (
    <ChipGroup legend={facet.legend}>
      {facet.options.map(({ value, label }) => (
        <Chip key={value} checked={chosen.includes(value)} onChange={(on) => onToggle(value, on)}>
          {label}
        </Chip>
      ))}
    </ChipGroup>
  );
}

function AuthorSelect({ author, setFilters }: { author: string | undefined; setFilters: SetFilters }) {
  const t = useTranslations("LibraryFilters");
  const { data: authors = [] } = useQuery(authorsQuery());
  // Keeps a chosen author listed even if no book has it anymore.
  const options = author && !authors.some((name) => normalizeText(name) === normalizeText(author)) ? [author, ...authors] : authors;

  return (
    <label className="flex flex-col gap-2">
      <span className="text-sm font-semibold">{t("author")}</span>
      <NativeSelect
        size="touch"
        className="w-full sm:w-80"
        value={options.find((name) => normalizeText(name) === normalizeText(author ?? "")) ?? ""}
        onChange={(event) => setFilters((current) => ({ ...current, author: event.target.value || undefined }))}
      >
        <NativeSelectOption value="">{t("anyAuthor")}</NativeSelectOption>
        {options.map((name) => (
          <NativeSelectOption key={name} value={name}>
            {name}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </label>
  );
}
