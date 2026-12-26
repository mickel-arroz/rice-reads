import { getTranslations } from "next-intl/server";

import { LibrarySubpage } from "@/components/books/library-subpage";
import { LoansView } from "@/components/books/loans-view";
import { PageHeader } from "@/components/layout/page-header";
import { requireUser } from "@/lib/current-user";

// Private pages read the session before rendering, so they block on the server.
export const instant = false;

export default async function LoansPage() {
  const [, t] = await Promise.all([requireUser(), getTranslations("Loans")]);

  return (
    <LibrarySubpage>
      <PageHeader title={t("title")} lead={t("lead")} />
      <LoansView />
    </LibrarySubpage>
  );
}
