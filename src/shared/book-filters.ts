import { z } from "zod";

import { ownerships, readingStatuses } from "./books";

// How a user narrows and orders their library: the same model in the URL of
// `/library`, in `GET /api/books` and in `Library.listBooks`.
//
// Every filter is optional, and they combine with AND. A filter that takes a
// list (reading statuses, ownerships, collections, authors) keeps a book that matches
// ANY of its values. A new filter is one more key here, one more `searchParam`
// (and `listKeys` entry if it is a list) and one more condition in `listBooks`.

/**
 * What a user orders by, each with its two directions: first the one they get
 * on choosing it, then its reverse. "Newest first" is the default order.
 */
export const sortCriteria = {
  added: ["newest", "oldest"],
  title: ["title", "title-desc"],
  author: ["author", "author-desc"],
  rating: ["rating", "rating-asc"],
} as const;
export type SortCriterion = keyof typeof sortCriteria;
export const bookSorts = [
  ...sortCriteria.added,
  ...sortCriteria.title,
  ...sortCriteria.author,
  ...sortCriteria.rating,
] as const;
/** The orders a user picks. */
export type UserBookSort = (typeof bookSorts)[number];
/** Every order the BFF accepts: the user's, plus `lent` (the loans, the longest out first). */
export const allBookSorts = [...bookSorts, "lent"] as const;
export type BookSort = (typeof allBookSorts)[number];

/** The criterion of `sort`: the default one for the loans order, which nobody picks. */
export function criterionOf(sort: BookSort): SortCriterion {
  const criteria = Object.keys(sortCriteria) as SortCriterion[];
  return criteria.find((criterion) => (sortCriteria[criterion] as readonly BookSort[]).includes(sort)) ?? "added";
}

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

/** The values a list filter takes. */
const listItems = {
  readingStatuses: z.enum(readingStatuses),
  ownerships: z.enum(ownerships),
  /** Ids of the user's Colecciones. */
  collections: z.uuid(),
  /** Authors, ignoring case and accents ("garcia marquez" finds "García Márquez"). */
  authors: z.string().trim().min(1).max(bookFilterLimits.author),
};

const scalars = {
  /** Words that must all appear in the title or author, ignoring case and accents. */
  q: optionalText(bookFilterLimits.q),
  sort: z.enum(allBookSorts).optional(),
};

export const bookFiltersSchema = z.object({
  ...scalars,
  readingStatuses: list(listItems.readingStatuses),
  ownerships: list(listItems.ownerships),
  collections: list(listItems.collections),
  authors: list(listItems.authors),
});
/** Every key optional: a missing filter doesn't narrow the list. */
export type BookFilters = Partial<z.output<typeof bookFiltersSchema>>;

/** The URL parameter of each filter; list filters repeat it (`?status=read&status=reading`). */
const searchParam = {
  q: "q",
  readingStatuses: "status",
  ownerships: "ownership",
  collections: "collection",
  authors: "author",
  sort: "sort",
} as const satisfies Record<keyof BookFilters, string>;

const listKeys = ["readingStatuses", "ownerships", "collections", "authors"] as const;
const textKeys = ["q", "sort"] as const;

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
  return lenientFiltersSchema.parse(rawFilters(params));
}

/** A list filter that keeps only its valid values. */
const lenientList = <T extends z.ZodType>(item: T) =>
  z
    .array(z.unknown())
    .optional()
    .transform((values) => values?.filter((value): value is z.input<T> => item.safeParse(value).success))
    .pipe(list(item));

/** `bookFiltersSchema`, but an invalid value is dropped instead of failing. */
const lenientFiltersSchema = z.object({
  q: scalars.q.catch(undefined),
  sort: scalars.sort.catch(undefined),
  readingStatuses: lenientList(listItems.readingStatuses),
  ownerships: lenientList(listItems.ownerships),
  collections: lenientList(listItems.collections),
  authors: lenientList(listItems.authors),
});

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
  return listKeys.reduce((count, key) => count + (filters[key]?.length ?? 0), 0);
}

/** Whether anything (filters or text search) narrows the list. */
export function isNarrowed(filters: BookFilters): boolean {
  return activeFilterCount(filters) > 0 || Boolean(filters.q);
}
