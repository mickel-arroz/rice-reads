"use client";

import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Chip, ChipGroup } from "@/components/ui/chip";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { BookFilters } from "@/shared/book-filters";
import { compareText, normalizeText } from "@/shared/text";

import { booksQuery } from "./book-queries";
import type { ListFacet } from "./filter-facets";

export type SetFilters = (update: (current: BookFilters) => BookFilters) => void;

/**
 * The filter panel: a chip group per list filter (a facet with no options,
 * like collections before the first one, isn't shown) and the author. It
 * unfolds below the filters button.
 */
export function FilterPanel({
  id,
  facets,
  filters,
  setFilters,
  onDone,
}: {
  id: string;
  facets: ListFacet[];
  filters: BookFilters;
  setFilters: SetFilters;
  onDone: () => void;
}) {
  const t = useTranslations("LibraryFilters");

  return (
    <motion.section
      id={id}
      aria-label={t("panel")}
      className="overflow-hidden rounded-2xl border bg-muted/40"
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="flex flex-col gap-5 p-4">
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
    </motion.section>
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
  const t = useTranslations("LibraryFilters");
  const [expanded, setExpanded] = useState(false);
  const chosen = facet.chosen(filters);
  const collapsed = facet.collapsedCount !== undefined && !expanded;
  // Collapsed, the first few options show, and any chosen one.
  const shown = collapsed
    ? facet.options.filter(({ value }, index) => index < facet.collapsedCount! || chosen.includes(value))
    : facet.options;

  return (
    <ChipGroup legend={facet.legend} hint={facet.hint}>
      {shown.map(({ value, label }) => (
        <Chip key={value} checked={chosen.includes(value)} onChange={(on) => onToggle(value, on)}>
          {label}
        </Chip>
      ))}
      {collapsed && (
        <Button variant="link" size="touch" className="px-2" onClick={() => setExpanded(true)}>
          {t("allCategories", { count: facet.options.length })}
        </Button>
      )}
    </ChipGroup>
  );
}

function AuthorSelect({ author, setFilters }: { author: string | undefined; setFilters: SetFilters }) {
  const t = useTranslations("LibraryFilters");
  const authors = useAuthors();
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

/**
 * The distinct authors of the whole library, alphabetically. Authors written
 * differently only in case or accents ("García", "garcia") are one author,
 * as the filter treats them; the first spelling found stands for them.
 */
function useAuthors(): string[] {
  const { data: books } = useQuery(booksQuery());
  return useMemo(() => {
    const byKey = new Map<string, string>();
    for (const { author } of books ?? []) {
      const key = normalizeText(author);
      if (!byKey.has(key)) byKey.set(key, author);
    }
    return [...byKey.values()].toSorted(compareText);
  }, [books]);
}
