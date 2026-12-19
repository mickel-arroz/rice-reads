import { getTranslations } from "next-intl/server";

import { RecommendationsView } from "@/components/recommendations/recommendations-view";
import { requireUser } from "@/lib/current-user";

// Private pages read the session before rendering, so they block on the server.
export const instant = false;

export default async function RecommendationsPage() {
  const [, t] = await Promise.all([requireUser(), getTranslations("Recommendations")]);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 py-2 md:py-8">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("lead")}</p>
      </header>
      <RecommendationsView />
    </div>
  );
}
