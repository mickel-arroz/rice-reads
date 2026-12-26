import { getTranslations } from "next-intl/server";

import { LoansView } from "@/components/books/loans-view";
import { PageHeader } from "@/components/layout/page-header";
import { pageClass } from "@/components/layout/page-width";
import { titled } from "@/i18n/page-title";
import { requireUser } from "@/lib/current-user";

// Private pages read the session before rendering, so they block on the server.
export const instant = false;

export const generateMetadata = titled("Loans.title");

export default async function LoansPage() {
  const [, t] = await Promise.all([requireUser(), getTranslations("Loans")]);

  return (
    <div className={`${pageClass} gap-6`}>
      <PageHeader title={t("title")} lead={t("lead")} />
      <LoansView />
    </div>
  );
}
