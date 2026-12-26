import { getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/layout/page-header";
import { pageClass } from "@/components/layout/page-width";
import { RecommendationsView } from "@/components/recommendations/recommendations-view";
import { titled } from "@/i18n/page-title";
import { requireUser } from "@/lib/current-user";

// Private pages read the session before rendering, so they block on the server.
export const instant = false;

export const generateMetadata = titled("Recommendations.title");

export default async function RecommendationsPage() {
  const [, t] = await Promise.all([requireUser(), getTranslations("Recommendations")]);

  return (
    <div className={`${pageClass} gap-6`}>
      <PageHeader title={t("title")} lead={t("lead")} />
      <RecommendationsView />
    </div>
  );
}
