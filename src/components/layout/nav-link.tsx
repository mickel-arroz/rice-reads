"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";

/**
 * A link that marks itself `aria-current="page"` on its own page or below it,
 * unless one of its `siblings` leads closer to the page.
 */
export function NavLink({
  href,
  siblings = [],
  ...props
}: ComponentProps<typeof Link> & { href: string; siblings?: string[] }) {
  const pathname = usePathname();
  const leadsHere = (to: string) => pathname === to || pathname.startsWith(`${to}/`);
  const isCurrent = leadsHere(href) && !siblings.some((other) => other.length > href.length && leadsHere(other));

  return <Link href={href} aria-current={isCurrent ? "page" : undefined} {...props} />;
}
