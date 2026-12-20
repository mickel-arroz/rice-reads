import { BookPlus, HandHeart, Library } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { LibraryView } from "@/components/books/library-view";
import { buttonVariants } from "@/components/ui/button";
import { requireUser } from "@/lib/current-user";

// Private pages read the session before rendering, so they block on the server.
export const instant = false;

export default async function LibraryPage() {
  const [user, t, tLoans, tCollections] = await Promise.all([
    requireUser(),
    getTranslations("Library"),
    getTranslations("Loans"),
    getTranslations("Collections"),
  ]);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 py-2 md:py-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="text-muted-foreground">{t("greeting", { name: user.name })}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/library/collections" className={buttonVariants({ variant: "outline", size: "touch" })}>
            <Library aria-hidden />
            {tCollections("link")}
          </Link>
          <Link href="/library/loans" className={buttonVariants({ variant: "outline", size: "touch" })}>
            <HandHeart aria-hidden />
            {tLoans("link")}
          </Link>
          <Link href="/library/new" className={buttonVariants({ size: "touch" })}>
            <BookPlus aria-hidden />
            {t("addBook")}
          </Link>
        </div>
      </header>
      <LibraryView />
      <div className="border-t pt-6">
        <SignOutButton />
      </div>
    </div>
  );
}
