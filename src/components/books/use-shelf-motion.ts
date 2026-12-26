"use client";

import { useLayoutEffect, useRef } from "react";

import { canMove, easePage } from "@/lib/motion";
import type { Book } from "@/shared/books";

/**
 * What a list does when its books change: the ones that stay in sight slide to their new place and, if it was
 * a filter (`filters` changed), the ones that arrive settle one after another. More books at the
 * end, or the first ones, are simply there. Gives the ref of the list, whose first children are the books.
 */
export function useShelfMotion(books: Book[] | undefined, filters: string) {
  const list = useRef<HTMLUListElement>(null);
  const last = useRef<{ filters: string; width: number; places: Map<string, { x: number; y: number }> } | null>(null);

  useLayoutEffect(() => {
    const before = last.current;
    // While skeletons take their place, the last ones are remembered: a book still there afterwards comes from where it was.
    if (!books) return;
    const shelf = list.current;
    const width = shelf?.clientWidth ?? 0;
    const items = [...(shelf?.children ?? [])].slice(0, books.length) as HTMLElement[];
    // Within the list: when the whole of it moves, its books don't.
    const places = new Map(
      items.map((item, index) => [books[index].id, { x: item.offsetLeft, y: item.offsetTop - (shelf?.offsetTop ?? 0) }]),
    );
    last.current = { filters, width, places };
    if (!before || !shelf || items.length === 0 || !canMove()) return;

    const resized = before.width !== width && before.width > 0;
    const { top } = shelf.getBoundingClientRect();
    const inSight = (y: number, height: number) => top + y < window.innerHeight && top + y + height > 0;
    let arrived = 0;
    items.forEach((item, index) => {
      const { id } = books[index];
      const old = before.places.get(id);
      const { x, y } = places.get(id)!;
      if (!inSight(y, item.offsetHeight)) return;
      if (old && inSight(old.y, item.offsetHeight)) {
        if (resized || (old.x === x && old.y === y)) return;
        item.animate([{ translate: `${old.x - x}px ${old.y - y}px` }, { translate: "0 0" }], { duration: 380, easing: easePage });
      } else if (before.filters !== filters) {
        item.animate([{ opacity: 0, translate: "0 10px" }, { opacity: 1, translate: "0 0" }], {
          duration: 300,
          delay: Math.min(arrived++, 8) * 30,
          easing: easePage,
          fill: "backwards",
        });
      }
    });
  }, [books, filters]);

  return list;
}
