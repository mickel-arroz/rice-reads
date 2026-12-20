"use client";

import { useQuery } from "@tanstack/react-query";
import { Library } from "lucide-react";
import { useTranslations } from "next-intl";

import { EmptyState } from "@/components/layout/empty-state";
import { QueryView } from "@/components/layout/query-view";

import { CollectionRow } from "./collection-row";
import { collectionsQuery } from "./collection-queries";
import { CreateCollectionForm } from "./create-collection-form";

/** The user's collections: create one, and open, rename or delete each. */
export function CollectionsView() {
  const t = useTranslations("Collections");
  const query = useQuery(collectionsQuery());

  return (
    <div className="flex flex-col gap-6">
      <CreateCollectionForm />
      <QueryView query={query} loading={t("loading")} error={t("loadError")} retry={t("retry")}>
        {(collections) =>
          collections.length === 0 ? (
            <EmptyState icon={Library} title={t("emptyTitle")} body={t("emptyBody")} />
          ) : (
            <section aria-labelledby="collections-heading" className="flex flex-col gap-2">
              <h2 id="collections-heading" className="text-sm text-muted-foreground">
                {t("count", { count: collections.length })}
              </h2>
              {/* Hairline rules between collections, not a stack of cards. */}
              <ul className="divide-y border-y">
                {collections.map((collection) => (
                  <li key={collection.id}>
                    <CollectionRow collection={collection} />
                  </li>
                ))}
              </ul>
            </section>
          )
        }
      </QueryView>
    </div>
  );
}
