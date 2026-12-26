"use client";

import { Menu } from "@base-ui/react/menu";
import { Popover } from "@base-ui/react/popover";
import { ArrowDownWideNarrow, Check, Search, SlidersHorizontal, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type RefObject } from "react";

import { Button } from "@/components/ui/button";
import { popupClass, popupItemClass } from "@/components/ui/popup";
import {
  activeFilterCount,
  bookFilterLimits,
  criterionOf,
  sortCriteria,
  type BookFilters,
  type SortCriterion,
  type UserBookSort,
} from "@/shared/book-filters";

import type { ListFacet } from "./filter-facets";
import { FilterPanel, type SetFilters } from "./filter-panel";

/** How long the search waits after the last keystroke before filtering. */
const searchDelayMs = 250;

/** A mark on a button's corner: something other than the default is chosen. */
const markClass = "pointer-events-none absolute rounded-full bg-primary text-primary-foreground";

/**
 * Search, filters and order in a single bar, like a card catalogue's drawer:
 * the text field and, sharing its frame, two icons that drop down the filters
 * and the order.
 */
export function LibraryToolbar({
  filters,
  setFilters,
  facets,
}: {
  filters: BookFilters;
  setFilters: SetFilters;
  facets: ListFacet[];
}) {
  const t = useTranslations("LibraryFilters");
  const bar = useRef<HTMLDivElement>(null);
  const [text, setText] = useSearchText(filters.q ?? "", setFilters);
  const count = activeFilterCount(filters);

  return (
    <div
      ref={bar}
      role="search"
      className="flex h-13 items-center rounded-xl border border-input bg-card pr-1 shadow-xs transition-colors has-[input:focus-visible]:border-ring has-[input:focus-visible]:ring-3 has-[input:focus-visible]:ring-ring/50"
    >
      <label className="relative h-full min-w-0 flex-1">
        <span className="sr-only">{t("search")}</span>
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={text}
          maxLength={bookFilterLimits.q}
          placeholder={t("searchPlaceholder")}
          onChange={(event) => setText(event.target.value)}
          className="size-full bg-transparent pr-1 pl-11 text-base text-ellipsis outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:appearance-none"
        />
      </label>
      {text && (
        <Button variant="ghost" size="icon-touch" aria-label={t("clearSearch")} onClick={() => setText("")}>
          <X aria-hidden />
        </Button>
      )}

      <span aria-hidden className="mx-1 h-6 w-px shrink-0 bg-border" />

      <Popover.Root>
        <Popover.Trigger
          render={<Button variant="ghost" size="icon-touch" className="relative" />}
          aria-label={count > 0 ? t("filtersActive", { count }) : t("filters")}
        >
          <SlidersHorizontal aria-hidden />
          {count > 0 && (
            <span
              aria-hidden
              className={`${markClass} top-0.5 right-0.5 flex h-4.5 min-w-4.5 items-center justify-center px-1 text-xs font-semibold tabular-nums`}
            >
              {count}
            </span>
          )}
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner anchor={bar} align="end" sideOffset={8} collisionPadding={16} className="z-40">
            <Popover.Popup
              aria-label={t("panel")}
              className={`${popupClass} max-h-(--available-height) w-(--anchor-width) max-w-88 overflow-y-auto overscroll-contain`}
            >
              <FilterPanel facets={facets} filters={filters} setFilters={setFilters} />
              {/* For a screen reader on a phone, which has no Escape key nor an "outside" to tap. */}
              <Popover.Close className="sr-only">{t("done")}</Popover.Close>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>

      <SortMenu
        // The loans order isn't one of the user's: only the loans page asks for it.
        sort={!filters.sort || filters.sort === "lent" ? "newest" : filters.sort}
        onSort={(sort) => setFilters((current) => ({ ...current, sort }))}
        anchor={bar}
      />
    </div>
  );
}

/**
 * The order in two steps: what to order by, which leaves the menu open, and
 * in which direction, said in that criterion's own words.
 */
function SortMenu({
  sort,
  onSort,
  anchor,
}: {
  sort: UserBookSort;
  onSort: (sort: UserBookSort) => void;
  anchor: RefObject<HTMLElement | null>;
}) {
  const t = useTranslations("LibraryFilters");
  const criterion = criterionOf(sort);

  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        render={<Button variant="ghost" size="icon-touch" className="relative" />}
        aria-label={t("sortedBy", { sort: `${t(`sortCriteria.${criterion}`)}, ${t(`sorts.${sort}`)}` })}
      >
        <ArrowDownWideNarrow aria-hidden />
        {sort !== "newest" && <span aria-hidden className={`${markClass} top-2 right-2 size-2`} />}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner anchor={anchor} align="end" sideOffset={8} collisionPadding={16} className="z-40">
          <Menu.Popup className={`${popupClass} max-h-(--available-height) min-w-56 overflow-y-auto p-1.5`}>
            <Menu.RadioGroup
              aria-label={t("sortBy")}
              value={criterion}
              onValueChange={(value: SortCriterion) => onSort(sortCriteria[value][0])}
            >
              {(Object.keys(sortCriteria) as SortCriterion[]).map((option) => (
                <SortOption key={option} value={option}>
                  {t(`sortCriteria.${option}`)}
                </SortOption>
              ))}
            </Menu.RadioGroup>
            <Menu.Separator className="mx-1.5 my-1.5 h-px bg-border" />
            <Menu.RadioGroup aria-label={t("sortDirection")} value={sort} onValueChange={onSort}>
              {sortCriteria[criterion].map((option) => (
                <SortOption key={option} value={option} closeOnClick>
                  {t(`sorts.${option}`)}
                </SortOption>
              ))}
            </Menu.RadioGroup>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

function SortOption({ value, closeOnClick, children }: { value: string; closeOnClick?: boolean; children: string }) {
  return (
    <Menu.RadioItem
      value={value}
      closeOnClick={closeOnClick}
      className={`${popupItemClass} text-sm data-checked:font-medium data-checked:text-primary pointer-fine:min-h-9`}
    >
      {children}
      <Menu.RadioItemIndicator>
        <Check aria-hidden className="size-4" />
      </Menu.RadioItemIndicator>
    </Menu.RadioItem>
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
