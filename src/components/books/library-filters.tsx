"use client";

import { AnimatePresence } from "motion/react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { activeFilterCount, bookFilterLimits, bookSorts, type BookFilters, type BookSort } from "@/shared/book-filters";

import { ActiveFilters } from "./active-filters";
import { useListFacets } from "./filter-facets";
import { FilterPanel, type SetFilters } from "./filter-panel";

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
  const facets = useListFacets();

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

      <AnimatePresence initial={false}>
        {open && (
          <FilterPanel
            id={panelId}
            facets={facets}
            filters={filters}
            setFilters={setFilters}
            onDone={() => setOpen(false)}
          />
        )}
      </AnimatePresence>

      <ActiveFilters facets={facets} filters={filters} setFilters={setFilters} onClearAll={clearAll} />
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

