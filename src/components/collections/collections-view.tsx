"use client";

import { useQuery } from "@tanstack/react-query";
import { Library } from "lucide-react";
import { useTranslations } from "next-intl";

import { EmptyState } from "@/components/layout/empty-state";
import { QueryView } from "@/components/layout/query-view";
import { Skeleton } from "@/components/ui/skeleton";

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
      <QueryView query={query} loading={t("loading")} skeleton={<CollectionsSkeleton />} error={t("loadError")} retry={t("retry")}>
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

/** Collections to come: a few spines on their shelf, a name and its count. */
export function CollectionsSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      <Skeleton className="h-4 w-28" />
      <div className="divide-y border-y">
        {["w-2/5", "w-1/2", "w-1/3"].map((width, index) => (
          <div key={width} className="flex items-center gap-4 py-3">
            <div className="flex w-16 shrink-0 items-end gap-1 border-b-4 border-shelf px-1">
              {["h-9", "h-11", "h-8", "h-10"].map((height) => (
                <Skeleton key={height} delay={index * 90} className={`w-2.5 rounded-cover ${height}`} />
              ))}
            </div>
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton delay={index * 90} className={`h-5 ${width}`} />
              <Skeleton delay={index * 90} className="h-4 w-20" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
