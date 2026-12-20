import { z } from "zod";

import { ownerships, readingStatuses } from "./books";
import { categoryCodes } from "./categories";

// How a user narrows and orders their library: the same model in the URL of
// `/library`, in `GET /api/books` and in `Library.listBooks`.
//
// Every filter is optional, and they combine with AND. A filter that takes a
// list (reading statuses, ownerships, categories) keeps a book that matches
// ANY of its values. A new filter is one more key here, one more `searchParam`
// (and `listKeys` entry if it is a list) and one more condition in `listBooks`.

/** How the list is ordered: newest first (the default), by title or by author. */
export const bookSorts = ["newest", "title", "author"] as const;
export type BookSort = (typeof bookSorts)[number];

export const bookFilterLimits = { q: 200, author: 150 } as const;

const list = <T extends z.ZodType>(item: T) =>
  z
    .array(item)
    .optional()
    .transform((values) => (values && values.length > 0 ? [...new Set(values)] : undefined));

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => value || undefined);

export const bookFiltersSchema = z.object({
  /** Words that must all appear in the title or author, ignoring case and accents. */
  q: optionalText(bookFilterLimits.q),
  readingStatuses: list(z.enum(readingStatuses)),
  ownerships: list(z.enum(ownerships)),
  /** Thema codes. */
  categories: list(z.enum(categoryCodes)),
  /** Ids of the user's Colecciones. */
  collections: list(z.uuid()),
  /** An author exactly as written in the books. */
  author: optionalText(bookFilterLimits.author),
  sort: z.enum(bookSorts).optional(),
});
/** Every key optional: a missing filter doesn't narrow the list. */
export type BookFilters = Partial<z.output<typeof bookFiltersSchema>>;

/** The URL parameter of each filter; list filters repeat it (`?status=read&status=reading`). */
const searchParam = {
  q: "q",
  readingStatuses: "status",
  ownerships: "ownership",
  categories: "category",
  collections: "collection",
  author: "author",
  sort: "sort",
} as const satisfies Record<keyof BookFilters, string>;

const listKeys = ["readingStatuses", "ownerships", "categories", "collections"] as const;
const textKeys = ["q", "author", "sort"] as const;

function rawFilters(params: URLSearchParams) {
  const raw: Record<string, unknown> = {};
  for (const key of listKeys) {
    const values = params.getAll(searchParam[key]);
    if (values.length > 0) raw[key] = values;
  }
  for (const key of textKeys) {
    const value = params.get(searchParam[key]);
    if (value !== null) raw[key] = value;
  }
  return raw;
}

/** The filters in `params`, or null if any of them is invalid (the BFF answers 400). */
export function parseBookFilters(params: URLSearchParams): BookFilters | null {
  const parsed = bookFiltersSchema.safeParse(rawFilters(params));
  return parsed.success ? parsed.data : null;
}

/**
 * The filters in `params`, dropping whatever is invalid instead of failing: for
 * a URL someone typed or an old bookmark.
 */
export function readBookFilters(params: URLSearchParams): BookFilters {
  const filters: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(rawFilters(params))) {
    const field = bookFiltersSchema.shape[key as keyof BookFilters];
    const values = Array.isArray(value) ? value : [value];
    const valid = values.filter((item) => field.safeParse(Array.isArray(value) ? [item] : item).success);
    if (valid.length > 0) filters[key] = Array.isArray(value) ? valid : valid[0];
  }
  return bookFiltersSchema.parse(filters);
}

/** `filters` as URL parameters (empty filters and the default sort are left out). */
export function bookFiltersToSearchParams(filters: BookFilters): URLSearchParams {
  const params = new URLSearchParams();
  for (const key of listKeys) for (const value of filters[key] ?? []) params.append(searchParam[key], value);
  for (const key of textKeys) {
    const value = filters[key];
    if (value && !(key === "sort" && value === "newest")) params.set(searchParam[key], value);
  }
  return params;
}

/** How many filters narrow the list (the text search and the order don't count). */
export function activeFilterCount(filters: BookFilters): number {
  return listKeys.reduce((count, key) => count + (filters[key]?.length ?? 0), 0) + (filters.author ? 1 : 0);
}

/** Whether anything (filters or text search) narrows the list. */
export function isNarrowed(filters: BookFilters): boolean {
  return activeFilterCount(filters) > 0 || Boolean(filters.q);
}
