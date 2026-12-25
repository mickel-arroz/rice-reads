import { getTranslations } from "next-intl/server";

import { BookPageFrame } from "@/components/books/book-detail";
import { LoansView } from "@/components/books/loans-view";
import { PageHeader } from "@/components/layout/page-header";
import { requireUser } from "@/lib/current-user";

// Private pages read the session before rendering, so they block on the server.
export const instant = false;

export default async function LoansPage() {
  const [, t] = await Promise.all([requireUser(), getTranslations("Loans")]);

  return (
    <BookPageFrame>
      <PageHeader title={t("title")} lead={t("lead")} />
      <LoansView />
    </BookPageFrame>
  );
}
