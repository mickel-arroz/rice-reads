import { BookMarked, Library, Sparkles, SquareLibrary } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { CSSProperties } from "react";

import { BookCover } from "@/components/books/book-cover";
import { buttonVariants } from "@/components/ui/button";

const features = [
  { key: "catalog", icon: Library },
  { key: "track", icon: BookMarked },
  { key: "collections", icon: SquareLibrary },
  { key: "recommendations", icon: Sparkles },
] as const;

/**
 * The hero's shelf: real books, bound the way Rice Reads binds a book without
 * a cover. Heights and the one leaning book make it read as a shelf, not a grid.
 */
const shelf = [
  { title: "Doña Bárbara", author: "Rómulo Gallegos", size: "92%", lean: "0deg" },
  { title: "Cien años de soledad", author: "Gabriel García Márquez", size: "100%", lean: "0deg" },
  { title: "Rayuela", author: "Julio Cortázar", size: "86%", lean: "0deg" },
  { title: "Pedro Páramo", author: "Juan Rulfo", size: "80%", lean: "0deg" },
  { title: "Ficciones", author: "Jorge Luis Borges", size: "90%", lean: "7deg" },
] as const;

export default function Home() {
  const t = useTranslations("Landing");

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-16 md:gap-24 md:py-6">
      <section className="flex flex-col gap-10 md:gap-14">
        <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:items-end lg:gap-14">
          <div className="flex flex-col gap-5">
            <h1 className="font-heading text-display font-semibold text-primary">Rice Reads</h1>
            <p className="font-heading text-2xl leading-snug font-medium text-balance md:text-3xl">{t("title")}</p>
          </div>
          <div className="flex flex-col gap-6 lg:pb-1">
            <p className="max-w-[34rem] text-lg leading-relaxed text-pretty text-muted-foreground">{t("lead")}</p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/register" className={buttonVariants({ size: "touch" })}>
                {t("register")}
              </Link>
              <Link href="/login" className={buttonVariants({ size: "touch", variant: "outline" })}>
                {t("login")}
              </Link>
            </div>
          </div>
        </div>

        <Shelf />
      </section>

      <section aria-labelledby="features-title" className="flex flex-col gap-6">
        <h2 id="features-title" className="font-heading text-2xl font-semibold tracking-tight md:text-3xl">
          {t("featuresTitle")}
        </h2>
        <ul className="grid gap-x-10 sm:grid-cols-2">
          {features.map(({ key, icon: Icon }) => (
            <li key={key} className="flex gap-4 border-t py-5">
              <Icon aria-hidden className="mt-1 size-5 shrink-0 text-primary" />
              <div className="flex flex-col gap-1">
                <h3 className="font-heading text-lg font-semibold">{t(`features.${key}.title`)}</h3>
                <p className="text-pretty text-muted-foreground">{t(`features.${key}.body`)}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Shelf() {
  return (
    <div aria-hidden className="relative">
      <div className="flex items-end justify-center gap-3 px-3 sm:gap-5 sm:px-6">
        {shelf.map((book, i) => (
          <div
            key={book.title}
            // On a phone three books stand overlapped, wide enough to show their
            // titles; from `sm` all five stand apart.
            className="flex min-w-0 origin-bottom-right items-end justify-center animate-shelve max-sm:w-30 max-sm:flex-none max-sm:not-first:-ml-5 max-sm:nth-[n+4]:hidden sm:max-w-44 sm:flex-1"
            style={{ "--i": i, "--lean": book.lean } as CSSProperties}
          >
            <BookCover book={{ ...book, coverUrl: null }} className="shrink-0" style={{ width: book.size }} />
          </div>
        ))}
      </div>
      <div className="h-3 rounded-sm bg-shelf shadow-[0_10px_18px_-10px] shadow-foreground/40" />
    </div>
  );
}
