import { BookPlus, HandHeart, Library } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { LibraryView } from "@/components/books/library-view";
import { PageHeader } from "@/components/layout/page-header";
import { RequiresConnectionLink } from "@/components/offline/offline-guard";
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
    <div className="mx-auto flex w-full max-w-[76rem] flex-col gap-6">
      <PageHeader
        title={t("title")}
        lead={t("greeting", { name: user.name })}
        actions={
          <>
            {/* In the header on a wide screen. On a phone "Add book" leads, full width; these follow. */}
            <Link href="/library/collections" className={buttonVariants({ variant: "ghost", size: "touch", className: "px-3 lg:hidden" })}>
              <Library aria-hidden />
              {tCollections("link")}
            </Link>
            <Link href="/library/loans" className={buttonVariants({ variant: "ghost", size: "touch", className: "px-3 lg:hidden" })}>
              <HandHeart aria-hidden />
              {tLoans("link")}
            </Link>
            <RequiresConnectionLink
              href="/library/new"
              className={buttonVariants({ size: "touch", className: "max-sm:order-first max-sm:w-full" })}
            >
              <BookPlus aria-hidden />
              {t("addBook")}
            </RequiresConnectionLink>
          </>
        }
      />
      <LibraryView />
    </div>
  );
}
