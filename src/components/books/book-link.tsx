"use client";

import Link from "next/link";
import type { ComponentProps } from "react";

import { bookHref, openBookPanel } from "./book-panel-url";

/**
 * A link to a book: it opens the book's panel over the current page. Opened
 * in another tab, it is the library with that panel.
 */
export function BookLink({ id, ...props }: { id: string } & Omit<ComponentProps<typeof Link>, "href">) {
  return (
    <Link
      {...props}
      href={bookHref(id)}
      prefetch={false}
      onNavigate={(event) => {
        event.preventDefault();
        openBookPanel(id);
      }}
    />
  );
}
