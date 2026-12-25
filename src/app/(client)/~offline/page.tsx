import { Library } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { MissingBookShelf } from "@/components/offline/missing-book-shelf";
import { ReloadButton } from "@/components/offline/reload-button";
import { buttonVariants } from "@/components/ui/button";

/**
 * What the service worker shows for a page opened offline that was never
 * visited (it precaches this one). Public and without data of its own.
 */
export default function OfflinePage() {
  const t = useTranslations("Offline");

  return (
    <article className="mx-auto flex w-full max-w-xl flex-col gap-8 py-6 md:py-16">
      <MissingBookShelf />
      <header className="flex flex-col gap-3">
        <h1 className="font-heading text-[2rem] leading-[1.1] font-semibold tracking-[-0.02em] text-balance md:text-[2.5rem]">
          {t("pageTitle")}
        </h1>
        <p className="max-w-prose text-lg leading-relaxed text-pretty text-muted-foreground">{t("pageBody")}</p>
      </header>
      <div className="flex flex-wrap gap-3">
        <Link href="/library" className={buttonVariants({ size: "touch" })}>
          <Library aria-hidden />
          {t("goToLibrary")}
        </Link>
        <ReloadButton>{t("retry")}</ReloadButton>
      </div>
    </article>
  );
}
