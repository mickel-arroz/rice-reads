import type { ReactNode } from "react";

import { MissingBookShelf } from "@/components/offline/missing-book-shelf";

import { pageClass } from "./page-width";

/** A page that stands in for the one asked for: what happened and the ways on from there. */
export function NoticePage({ title, body, children }: { title: string; body: string; children: ReactNode }) {
  return (
    <article className={`${pageClass} gap-8 py-6 md:py-16`}>
      <MissingBookShelf />
      <header className="flex flex-col gap-3">
        <h1 className="font-heading text-[2rem] leading-[1.1] font-semibold tracking-[-0.02em] text-balance md:text-[2.5rem]">
          {title}
        </h1>
        <p className="max-w-prose text-lg leading-relaxed text-pretty text-muted-foreground">{body}</p>
      </header>
      <div className="flex flex-wrap gap-3">{children}</div>
    </article>
  );
}
