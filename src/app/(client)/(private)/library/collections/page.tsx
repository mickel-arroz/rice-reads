import { getTranslations } from "next-intl/server";

import { BookPageFrame } from "@/components/books/book-detail";
import { CollectionsView } from "@/components/collections/collections-view";
import { PageHeader } from "@/components/layout/page-header";
import { requireUser } from "@/lib/current-user";

// Private pages read the session before rendering, so they block on the server.
export const instant = false;

export default async function CollectionsPage() {
  const [, t] = await Promise.all([requireUser(), getTranslations("Collections")]);

  return (
    <BookPageFrame>
      <PageHeader title={t("title")} lead={t("lead")} />
      <CollectionsView />
    </BookPageFrame>
  );
}
