"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";

import { collectionsQuery } from "@/components/collections/collection-queries";
import type { BookFilters } from "@/shared/book-filters";
import { ownerships, readingStatuses } from "@/shared/books";
import { categoryCodes } from "@/shared/categories";

/** The filters that take a list of values; a book matches any of them. */
export type ListFilter = "readingStatuses" | "ownerships" | "categories" | "collections";

type Value<K extends ListFilter> = NonNullable<BookFilters[K]>[number];

/**
 * One list filter as the screens show it: a chip group in the filter panel
 * and a removable tag per chosen value. Declared once here, so a new list
 * filter is one more entry (and its key in `book-filters.ts`).
 */
export type ListFacet = {
  key: ListFilter;
  legend: string;
  hint?: string;
  options: { value: string; label: string }[];
  /** When there are many options: how many show at first, and the label of the button that shows them all. */
  collapse?: { count: number; expandLabel: string };
  /** The chosen values. */
  chosen: (filters: BookFilters) => string[];
  /** `filters` with `value` chosen or not. */
  toggle: (filters: BookFilters, value: string, chosen: boolean) => BookFilters;
  /** A chosen value's label, even if it is no longer an option (a collection deleted elsewhere). */
  labelOf: (value: string) => string;
};

function facet<K extends ListFilter>(
  key: K,
  values: readonly Value<K>[],
  label: (value: Value<K>) => string,
  extra: { legend: string; hint?: string; collapse?: ListFacet["collapse"]; fallback?: string },
): ListFacet {
  const isValue = (value: string): value is Value<K> => values.includes(value as Value<K>);
  const chosen = (filters: BookFilters): Value<K>[] => (filters[key] ?? []) as Value<K>[];
  return {
    key,
    ...extra,
    options: values.map((value) => ({ value, label: label(value) })),
    chosen,
    toggle: (filters, value, on) => {
      const rest = chosen(filters).filter((v) => v !== value);
      const next = on && isValue(value) ? [...rest, value] : rest;
      return { ...filters, [key]: next.length > 0 ? next : undefined };
    },
    labelOf: (value) => (isValue(value) ? label(value) : (extra.fallback ?? value)),
  };
}

/** The library's list filters, in the order the panel shows them. */
export function useListFacets(): ListFacet[] {
  const t = useTranslations("LibraryFilters");
  const status = useTranslations("BookStatus");
  const categories = useTranslations("Categories");
  const { data: collections = [] } = useQuery(collectionsQuery());
  const collectionName = new Map(collections.map((collection) => [collection.id, collection.name]));

  return [
    facet("readingStatuses", readingStatuses, (value) => status(`readingStatuses.${value}`), {
      legend: t("readingStatus"),
    }),
    facet("ownerships", ownerships, (value) => status(`ownerships.${value}`), { legend: t("ownership") }),
    facet("categories", categoryCodes, (code) => categories(code), {
      legend: t("categories"),
      hint: t("categoriesHint"),
      // Twenty categories fill a phone screen.
      collapse: { count: 6, expandLabel: t("allCategories", { count: categoryCodes.length }) },
    }),
    facet("collections", [...collectionName.keys()], (id) => collectionName.get(id) ?? t("someCollection"), {
      legend: t("collections"),
      fallback: t("someCollection"),
    }),
  ];
}
