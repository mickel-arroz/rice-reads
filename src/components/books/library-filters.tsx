"use client";

import { useQuery } from "@tanstack/react-query";
import { Check, Search, SlidersHorizontal, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useMemo, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { activeFilterCount, bookFilterLimits, bookSorts, type BookFilters, type BookSort } from "@/shared/book-filters";
import { ownerships, readingStatuses } from "@/shared/books";
import { categoryCodes } from "@/shared/categories";

import { collectionsQuery } from "@/components/collections/collection-queries";

import { booksQuery } from "./book-queries";

type SetFilters = (update: (current: BookFilters) => BookFilters) => void;

/** The filters that take a list of values. */
type ListFilter = "readingStatuses" | "ownerships" | "categories" | "collections";

/** How many categories the panel shows before "all categories". */
const collapsedCategories = 6;

/** How long the search waits after the last keystroke before filtering. */
const searchDelayMs = 250;

/**
 * Search, filters and order of the library, touch-first: a search field, a
 * "Filters" button that opens the filter panel, the order, and the active
 * filters as removable tags with a "clear all".
 */
export function LibraryFilters({ filters, setFilters }: { filters: BookFilters; setFilters: SetFilters }) {
  const t = useTranslations("LibraryFilters");
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const count = activeFilterCount(filters);
  const [text, setText] = useSearchText(filters.q ?? "", setFilters);

  const clearAll = () => setFilters((current) => ({ sort: current.sort }));

  return (
    <div className="flex flex-col gap-3">
      <div role="search" className="flex flex-col gap-3">
        <label className="relative block">
          <span className="sr-only">{t("search")}</span>
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={text}
            maxLength={bookFilterLimits.q}
            placeholder={t("searchPlaceholder")}
            onChange={(event) => setText(event.target.value)}
            className="h-12 w-full rounded-xl border border-input bg-card pr-12 pl-11 text-base shadow-xs transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30 [&::-webkit-search-cancel-button]:appearance-none"
          />
          {text && (
            <button
              type="button"
              aria-label={t("clearSearch")}
              onClick={() => setText("")}
              className="absolute top-1/2 right-0.5 flex size-11 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <X aria-hidden className="size-5" />
            </button>
          )}
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={open ? "secondary" : "outline"}
            size="touch"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen(!open)}
          >
            <SlidersHorizontal aria-hidden />
            {t("filters")}
            {count > 0 && (
              <span className="ml-0.5 inline-flex min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-sm font-semibold text-primary-foreground tabular-nums">
                <span aria-hidden>{count}</span>
                <span className="sr-only">{t("activeCount", { count })}</span>
              </span>
            )}
          </Button>
          <NativeSelect
            size="touch"
            className="ml-auto"
            aria-label={t("sortLabel")}
            value={filters.sort ?? "newest"}
            onChange={(event) => setFilters((current) => ({ ...current, sort: event.target.value as BookSort }))}
          >
            {bookSorts.map((sort) => (
              <NativeSelectOption key={sort} value={sort}>
                {t(`sorts.${sort}`)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
      </div>

      {open && <FilterPanel id={panelId} filters={filters} setFilters={setFilters} onDone={() => setOpen(false)} />}

      <ActiveFilters filters={filters} setFilters={setFilters} onClearAll={clearAll} />
    </div>
  );
}

/**
 * The search text as typed, sent to the filters once the user pauses typing.
 * Follows the filters when they change elsewhere (e.g. "clear all").
 */
function useSearchText(q: string, setFilters: SetFilters) {
  const [text, setText] = useState(q);
  const [syncedQ, setSyncedQ] = useState(q);
  if (q !== syncedQ) {
    setSyncedQ(q);
    if (q !== text.trim()) setText(q);
  }
  useEffect(() => {
    if (text.trim() === q) return;
    const timer = setTimeout(() => setFilters((current) => ({ ...current, q: text })), searchDelayMs);
    return () => clearTimeout(timer);
  }, [text, q, setFilters]);
  return [text, setText] as const;
}

function FilterPanel({
  id,
  filters,
  setFilters,
  onDone,
}: {
  id: string;
  filters: BookFilters;
  setFilters: SetFilters;
  onDone: () => void;
}) {
  const t = useTranslations("LibraryFilters");
  const status = useTranslations("BookStatus");
  const categories = useTranslations("Categories");
  const authors = useAuthors();
  // Twenty categories fill a phone screen: the first few (and any chosen) until asked for all.
  const [allCategories, setAllCategories] = useState(false);
  const shownCategories = allCategories
    ? categoryCodes
    : categoryCodes.filter((code, index) => index < collapsedCategories || filters.categories?.includes(code));

  function toggle<K extends ListFilter>(
    key: K,
    value: NonNullable<BookFilters[K]>[number],
    checked: boolean,
  ) {
    setFilters((current) => {
      const values = (current[key] ?? []) as (typeof value)[];
      return { ...current, [key]: checked ? [...values, value] : values.filter((v) => v !== value) };
    });
  }

  return (
    <section id={id} aria-label={t("panel")} className="flex flex-col gap-5 rounded-2xl border bg-muted/40 p-4">
      <ChipGroup legend={t("readingStatus")}>
        {readingStatuses.map((value) => (
          <Chip
            key={value}
            checked={filters.readingStatuses?.includes(value) ?? false}
            onChange={(checked) => toggle("readingStatuses", value, checked)}
          >
            {status(`readingStatuses.${value}`)}
          </Chip>
        ))}
      </ChipGroup>

      <ChipGroup legend={t("ownership")}>
        {ownerships.map((value) => (
          <Chip
            key={value}
            checked={filters.ownerships?.includes(value) ?? false}
            onChange={(checked) => toggle("ownerships", value, checked)}
          >
            {status(`ownerships.${value}`)}
          </Chip>
        ))}
      </ChipGroup>

      <ChipGroup legend={t("categories")} hint={t("categoriesHint")}>
        {shownCategories.map((code) => (
          <Chip
            key={code}
            checked={filters.categories?.includes(code) ?? false}
            onChange={(checked) => toggle("categories", code, checked)}
          >
            {categories(code)}
          </Chip>
        ))}
        {!allCategories && (
          <Button variant="link" size="touch" className="px-2" onClick={() => setAllCategories(true)}>
            {t("allCategories", { count: categoryCodes.length })}
          </Button>
        )}
      </ChipGroup>

      <CollectionChips filters={filters} onToggle={(id, checked) => toggle("collections", id, checked)} />

      <label className="flex flex-col gap-2">
        <span className="text-sm font-semibold">{t("author")}</span>
        <NativeSelect
          size="touch"
          className="w-full sm:w-80"
          value={filters.author ?? ""}
          onChange={(event) => setFilters((current) => ({ ...current, author: event.target.value }))}
        >
          <NativeSelectOption value="">{t("anyAuthor")}</NativeSelectOption>
          {/* Keeps a chosen author listed even if no book has it anymore. */}
          {[...new Set([...(filters.author ? [filters.author] : []), ...authors])].map((author) => (
            <NativeSelectOption key={author} value={author}>
              {author}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </label>

      <Button size="touch" className="self-stretch sm:self-end" onClick={onDone}>
        {t("done")}
      </Button>
    </section>
  );
}

/** The user's collections as filter chips; nothing until they have one. */
function CollectionChips({ filters, onToggle }: { filters: BookFilters; onToggle: (id: string, checked: boolean) => void }) {
  const t = useTranslations("LibraryFilters");
  const { data: collections } = useQuery(collectionsQuery());
  if (!collections || collections.length === 0) return null;
  return (
    <ChipGroup legend={t("collections")}>
      {collections.map((collection) => (
        <Chip
          key={collection.id}
          checked={filters.collections?.includes(collection.id) ?? false}
          onChange={(checked) => onToggle(collection.id, checked)}
        >
          {collection.name}
        </Chip>
      ))}
    </ChipGroup>
  );
}

/** The distinct authors of the whole library, alphabetically. */
function useAuthors(): string[] {
  const { data: books } = useQuery(booksQuery());
  return useMemo(() => {
    const collator = new Intl.Collator(undefined, { sensitivity: "base", numeric: true });
    return [...new Set(books?.map((book) => book.author))].toSorted(collator.compare);
  }, [books]);
}

export function ChipGroup({ legend, hint, children }: { legend: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-semibold">
        {legend}
        {hint && <span className="ml-2 font-normal text-muted-foreground">{hint}</span>}
      </legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

/**
 * A toggleable value: a real checkbox drawn as a pill. When it saves data
 * (not just a filter), pass the offline guard's `disabled` and `aria-describedby`.
 */
export function Chip({
  checked,
  onChange,
  children,
  ...inputProps
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
  disabled?: boolean;
  "aria-describedby"?: string;
}) {
  return (
    <label className="relative inline-flex min-h-11 items-center gap-1.5 rounded-full border bg-card px-3.5 py-2 text-sm transition-colors has-checked:border-primary has-checked:bg-primary/10 has-checked:font-medium has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-disabled:opacity-50">
      <input
        type="checkbox"
        // Covers the whole pill, so a tap anywhere on it hits the checkbox itself.
        className="absolute inset-0 size-full cursor-pointer appearance-none rounded-full outline-none disabled:cursor-not-allowed"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        {...inputProps}
      />
      {checked && <Check aria-hidden className="size-4 text-primary" />}
      {children}
    </label>
  );
}

/** The active filters as tags that remove themselves on tap, plus "clear all". */
function ActiveFilters({
  filters,
  setFilters,
  onClearAll,
}: {
  filters: BookFilters;
  setFilters: SetFilters;
  onClearAll: () => void;
}) {
  const t = useTranslations("LibraryFilters");
  const status = useTranslations("BookStatus");
  const categories = useTranslations("Categories");

  const { data: collections } = useQuery(collectionsQuery());
  const collectionName = (id: string) => collections?.find((collection) => collection.id === id)?.name;

  const without = <K extends ListFilter>(key: K, value: string) => () =>
    setFilters((current) => ({ ...current, [key]: current[key]?.filter((v) => v !== value) }));

  const tags = [
    ...(filters.readingStatuses ?? []).map((value) => ({
      key: `status-${value}`,
      label: status(`readingStatuses.${value}`),
      remove: without("readingStatuses", value),
    })),
    ...(filters.ownerships ?? []).map((value) => ({
      key: `ownership-${value}`,
      label: status(`ownerships.${value}`),
      remove: without("ownerships", value),
    })),
    ...(filters.categories ?? []).map((code) => ({
      key: `category-${code}`,
      label: categories(code),
      remove: without("categories", code),
    })),
    ...(filters.collections ?? []).map((id) => ({
      key: `collection-${id}`,
      // A collection deleted elsewhere (or not loaded yet) still shows, so it can be removed.
      label: collectionName(id) ?? t("someCollection"),
      remove: without("collections", id),
    })),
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
