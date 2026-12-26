"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";

import { canMove, easePage } from "@/lib/motion";

/** The pages from left to right, as the navigation lists them. */
const order = ["/", "/login", "/register", "/library", "/library/collections", "/library/loans", "/library/new", "/recommendations", "/about"];

/**
 * Each page comes in from the side it is on, like a leaf being turned: from the right going
 * forward, from the left coming back. Only what is in `main` moves; the first page is simply there.
 */
export function PageTurn() {
  const pathname = usePathname();
  const last = useRef(pathname);

  useLayoutEffect(() => {
    const from = last.current;
    last.current = pathname;
    if (from === pathname || !canMove()) return;
    const side = order.indexOf(pathname) < order.indexOf(from) ? -1 : 1;
    document
      .getElementById("content")
      ?.animate([{ opacity: 0, translate: `${side * 28}px 0` }, { opacity: 1, translate: "0 0" }], {
        duration: 320,
        easing: easePage,
      });
  }, [pathname]);

  return null;
}
