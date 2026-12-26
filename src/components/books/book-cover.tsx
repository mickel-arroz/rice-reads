"use client";

import { cn } from "cn";
import { useState, type CSSProperties } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import type { Book } from "@/shared/books";

import { BindingScene, sceneCount } from "./binding-scenes";

/**
 * A book's Portada at a 2:3 ratio, sized by `className`, or a typeset
 * cloth binding for a book without one. While the Portada loads there is a
 * skeleton, never the binding: it would look like the wrong cover. Decorative (the title is always
 * shown next to it) unless `alt` describes it.
 */
export function BookCover({
  book,
  alt,
  className,
  style,
}: {
  book: Pick<Book, "title" | "coverUrl"> & { id?: string; author?: string };
  alt?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const url = book.coverUrl;
  // Of the image it was seen with: another one starts loading again.
  const [settled, setSettled] = useState<{ url: string; failed: boolean } | null>(null);
  const state = settled && settled.url === url ? (settled.failed ? "failed" : "loaded") : "loading";
  return (
    <div
      aria-hidden={alt === undefined}
      // Which book it is, for its cover to fly to the panel (`book-flight.ts`).
      data-book-cover={book.id}
      style={style}
      className={cn(
        "relative aspect-2/3 overflow-hidden rounded-cover shadow-book ring-1 ring-foreground/10",
        className,
      )}
    >
      {url && state !== "failed" ? (
        <>
          {/* Stronger than other skeletons: on a surface this big, their beat can hardly be seen. */}
          {state === "loading" && <Skeleton className="absolute inset-0 rounded-none bg-foreground/16" />}
          {/* A plain <img>: covers are already optimized WebP, served with long-lived caching. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={url}
            // One already in the browser's cache is shown at once, with no skeleton in between.
            ref={(image) => {
              if (image?.complete && image.naturalWidth > 0 && state === "loading") setSettled({ url, failed: false });
            }}
            src={url}
            alt={alt ?? ""}
            loading="lazy"
            decoding="async"
            onLoad={() => setSettled({ url, failed: false })}
            onError={() => setSettled({ url, failed: true })}
            className={cn(
              "absolute inset-0 size-full object-cover transition-opacity duration-200 motion-reduce:transition-none",
              state === "loading" && "opacity-0",
            )}
          />
        </>
      ) : (
        <CoverPlaceholder title={book.title} author={book.author} />
      )}
      {/* The crease where the cover meets the spine, on photos and bindings alike. */}
      <span className="pointer-events-none absolute inset-y-0 left-[8%] w-px bg-crease mix-blend-overlay" />
    </div>
  );
}

/**
 * The cloths a placeholder can be bound in (`--cloth-*` in globals.css):
 * sober cloths, all with at least 4.5:1 contrast against their gilt letters.
 * Each comes with the second ink of its picture (`--cloth-*-ink`).
 */
const clothCount = 7;

/** The same title always gets the same cloth and the same picture. */
function bindingFor(title: string) {
  let hash = 0;
  for (const char of title) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  hash = Math.abs(hash);
  return { cloth: `--cloth-${(hash % clothCount) + 1}`, scene: Math.floor(hash / clothCount) % sceneCount };
}

/** The title's size, in % of the cover's width: smaller for a long title, or for a word that wouldn't fit its line. */
function titleSize(title: string): number {
  const longestWord = Math.max(...title.split(/\s+/).map((word) => word.length));
  return Math.min(title.length > 45 ? 8 : title.length > 24 ? 9.4 : 13, 106 / longestWord);
}

/**
 * A clothbound binding with a picture and gilt letters, like those of the old
 * illustrated editions, for a book without a Portada.
 * Small covers (a list thumbnail) show only the initial; from 6rem wide the
 * title and author are set in full. Their text is drawn by CSS from
 * `data-text`, not DOM text: the real title is always next to the cover, so
 * the binding adds nothing to read aloud, find in the page or match in tests.
 */
export function CoverPlaceholder({ title, author }: { title: string; author?: string }) {
  const initial = title.trim().charAt(0).toLocaleUpperCase() || "·";
  const { cloth, scene } = bindingFor(title);
  return (
    <div
      className="@container relative size-full text-cloth-ink"
      style={
        {
          "--second-ink": `var(${cloth}-ink)`,
          "--tint": `color-mix(in oklab, var(${cloth}), white 17%)`,
          "--shade": `color-mix(in oklab, var(${cloth}), black 42%)`,
          backgroundColor: `var(${cloth})`,
        } as CSSProperties
      }
    >
      <BindingScene scene={scene} />
      {/* Over the picture too: the light on the cloth, the fold of the spine and the weave. */}
      <div className="absolute inset-0" style={{ backgroundImage: "var(--cloth-sheen), var(--cloth-spine), var(--cloth-weave)" }} />
      <div className="absolute inset-y-[5%] right-[7%] left-[14%] rounded-[1px] border border-current/45 @[6rem]:hidden" />
      <span
        data-text={initial}
        className="absolute inset-0 left-[8%] flex items-center justify-center font-heading text-[46cqw] leading-none font-medium before:content-[attr(data-text)] @[6rem]:hidden"
      />
      <div className="absolute top-[7%] right-[11%] left-[19%] hidden h-[39%] flex-col justify-center text-center @[6rem]:flex">
        <span
          data-text={title}
          style={{ fontSize: `${titleSize(title)}cqw` }}
          className="line-clamp-5 bg-foil bg-clip-text pb-[0.12em] font-heading leading-[1.18] font-semibold text-balance text-transparent before:content-[attr(data-text)]"
        />
      </div>
      {author && (
        <span
          data-text={author}
          className="absolute right-[15%] bottom-[5%] left-[23%] hidden truncate text-center text-[6.5cqw] leading-tight italic before:content-[attr(data-text)] @[6rem]:block"
        />
      )}
    </div>
  );
}
