"use client";

import Link from "next/link";
import type { ComponentProps } from "react";

import { rememberOrigin } from "./book-flight";
import { bookHref } from "./book-panel-url";
import { openBookPanel } from "./open-book";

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
      onClick={(event) => rememberOrigin(event.currentTarget, id)}
      onNavigate={(event) => {
        event.preventDefault();
        openBookPanel(id);
      }}
    />
  );
}
