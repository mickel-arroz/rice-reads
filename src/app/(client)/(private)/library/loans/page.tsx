import { getTranslations } from "next-intl/server";

import { BookPageFrame } from "@/components/books/book-detail";
import { LoansView } from "@/components/books/loans-view";
import { requireUser } from "@/lib/current-user";

// Private pages read the session before rendering, so they block on the server.
export const instant = false;

export default async function LoansPage() {
  const [, t] = await Promise.all([requireUser(), getTranslations("Loans")]);

  return (
    <BookPageFrame>
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground">{t("lead")}</p>
      </header>
      <LoansView />
    </BookPageFrame>
  );
}
