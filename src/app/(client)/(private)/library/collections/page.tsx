import { getTranslations } from "next-intl/server";

import { CollectionsView } from "@/components/collections/collections-view";
import { PageHeader } from "@/components/layout/page-header";
import { pageClass } from "@/components/layout/page-width";
import { titled } from "@/i18n/page-title";
import { requireUser } from "@/lib/current-user";

// Private pages read the session before rendering, so they block on the server.
export const instant = false;

export const generateMetadata = titled("Collections.title");

export default async function CollectionsPage() {
  const [, t] = await Promise.all([requireUser(), getTranslations("Collections")]);

  return (
    <div className={`${pageClass} gap-6`}>
      <PageHeader title={t("title")} lead={t("lead")} />
      <CollectionsView />
    </div>
  );
}
