import { getTranslations } from "next-intl/server";

import { BookPageFrame } from "@/components/books/book-detail";
import { CollectionsView } from "@/components/collections/collections-view";
import { requireUser } from "@/lib/current-user";

// Private pages read the session before rendering, so they block on the server.
export const instant = false;

export default async function CollectionsPage() {
  const [, t] = await Promise.all([requireUser(), getTranslations("Collections")]);

  return (
    <BookPageFrame>
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground">{t("lead")}</p>
      </header>
      <CollectionsView />
    </BookPageFrame>
  );
}
