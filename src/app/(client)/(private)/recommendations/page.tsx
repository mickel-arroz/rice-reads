import { getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/layout/page-header";
import { RecommendationsView } from "@/components/recommendations/recommendations-view";
import { requireUser } from "@/lib/current-user";

// Private pages read the session before rendering, so they block on the server.
export const instant = false;

export default async function RecommendationsPage() {
  const [, t] = await Promise.all([requireUser(), getTranslations("Recommendations")]);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
      <PageHeader title={t("title")} lead={t("lead")} />
      <RecommendationsView />
    </div>
  );
}
