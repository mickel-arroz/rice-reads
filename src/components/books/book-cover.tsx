import { cn } from "cn";
import type { CSSProperties } from "react";

import type { Book } from "@/shared/books";

/**
 * A book's Portada at a 2:3 ratio, sized by `className`, or a typeset
 * cyanotype binding for a book without one. Decorative (the title is always
 * shown next to it) unless `alt` describes it.
 */
export function BookCover({
  book,
  alt,
  className,
  style,
}: {
  book: Pick<Book, "title" | "coverUrl"> & { author?: string };
  alt?: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      aria-hidden={alt === undefined}
      style={style}
      className={cn(
        "relative aspect-2/3 overflow-hidden rounded-cover shadow-book ring-1 ring-foreground/10",
        className,
      )}
    >
      {book.coverUrl ? (
        // A plain <img>: covers are already optimized WebP, served with long-lived caching.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={book.coverUrl} alt={alt ?? ""} decoding="async" className="size-full object-cover" />
      ) : (
        <CoverPlaceholder title={book.title} author={book.author} />
      )}
      {/* The crease where the cover meets the spine, on photos and bindings alike. */}
      <span className="pointer-events-none absolute inset-y-0 left-[6%] w-px bg-white/25 mix-blend-overlay" />
    </div>
  );
}

/**
 * The cloths a placeholder can be bound in: cyanotype blues and teals, all
 * with at least 4.5:1 contrast against the pale title ink.
 */
const cloths = ["#123f5a", "#0e6b85", "#1c6b63", "#2a4f73", "#256f69"] as const;

/** The same title always gets the same cloth. */
function clothFor(title: string): string {
  let hash = 0;
  for (const char of title) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return cloths[Math.abs(hash) % cloths.length];
}

/**
 * A clothbound binding with its title blind-stamped inside a ruled frame.
 * Small covers (a list thumbnail) show only the initial; from 6rem wide the
 * title and author are set in full. The stamped text is drawn by CSS from
 * `data-text`, not DOM text: the real title is always next to the cover, so
 * the binding adds nothing to read aloud, find in the page or match in tests.
 */
export function CoverPlaceholder({ title, author }: { title: string; author?: string }) {
  const initial = title.trim().charAt(0).toLocaleUpperCase() || "·";
  return (
    <div
      className="@container relative size-full text-[#eaf6f7]"
      style={{
        backgroundColor: clothFor(title),
        backgroundImage:
          "radial-gradient(120% 70% at 85% 0%, rgb(255 255 255 / 0.16), transparent 60%), linear-gradient(90deg, rgb(0 0 0 / 0.28) 0 6%, rgb(255 255 255 / 0.06) 6% 7%, transparent 7%)",
      }}
    >
      <div className="absolute inset-y-[5%] right-[7%] left-[13%] rounded-[1px] border border-current/35 outline outline-offset-[-4px] outline-current/15 @[6rem]:outline-offset-[-6px]" />
      <span
        data-text={initial}
        className="absolute inset-0 left-[6%] flex items-center justify-center font-heading text-[46cqw] leading-none font-medium before:content-[attr(data-text)] @[6rem]:hidden"
      />
      <div className="absolute inset-y-[11%] right-[13%] left-[19%] hidden flex-col justify-between @[6rem]:flex">
        <span
          data-text={title}
          className="line-clamp-5 font-heading text-[11cqw] leading-[1.1] font-semibold tracking-tight text-balance before:content-[attr(data-text)]"
        />
        {author && (
          <span
            data-text={author}
            className="line-clamp-2 text-[7.5cqw] leading-tight italic opacity-85 before:content-[attr(data-text)]"
          />
        )}
      </div>
    </div>
  );
}
