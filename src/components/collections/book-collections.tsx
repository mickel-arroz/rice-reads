"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { RequiresConnectionLink, useOfflineGuard } from "@/components/offline/offline-guard";
import { buttonVariants } from "@/components/ui/button";
import { Chip, ChipGroup } from "@/components/ui/chip";
import { Skeleton } from "@/components/ui/skeleton";
import { textLink } from "@/components/ui/text-link";

import { collectionsQuery, useSetBookInCollection } from "./collection-queries";

/** On a book's page: the user's collections as toggles, to put the book in or take it out of each. */
export function BookCollections({ bookId }: { bookId: string }) {
  const t = useTranslations("Collections");
  const { data: collections, isFetching } = useQuery(collectionsQuery());
  const setInCollection = useSetBookInCollection(bookId);
  const guard = useOfflineGuard();
  // What the user just tapped, shown until the server answers (then the list is the truth again).
  const [tapped, setTapped] = useState<Record<string, boolean>>({});

  function toggle(collectionId: string, inCollection: boolean) {
    setTapped((current) => ({ ...current, [collectionId]: inCollection }));
    setInCollection.mutate(
      { collectionId, inCollection },
      {
        onSettled: () =>
          setTapped((current) => {
            const next = { ...current };
            delete next[collectionId];
            return next;
          }),
      },
    );
  }

  if (!collections) {
    // Failed or offline without them: there is nothing to toggle.
    if (!isFetching) return null;
    return (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-4 w-24" />
        <div className="flex gap-2">
          {["w-24", "w-32", "w-20"].map((width, index) => (
            <Skeleton key={width} delay={index * 90} className={`h-11 rounded-full ${width}`} />
          ))}
        </div>
      </div>
    );
  }

  if (collections.length === 0) {
    return (
      <section className="flex flex-col gap-1">
        <h2 className="text-sm font-medium">{t("title")}</h2>
        <p className="text-sm text-muted-foreground">
          {t("bookNone")}{" "}
          <RequiresConnectionLink
            href="/library/collections"
            className={textLink({ tone: "accent" })}
          >
            {t("bookCreateFirst")}
          </RequiresConnectionLink>
        </p>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-1">
      <ChipGroup legend={t("title")} hint={t("bookHint")}>
        {collections.map((collection) => (
          <Chip
            key={collection.id}
            checked={tapped[collection.id] ?? collection.bookIds.includes(bookId)}
            onChange={(inCollection) => toggle(collection.id, inCollection)}
            {...guard()}
          >
            {collection.name}
          </Chip>
        ))}
        <Link
          href="/library/collections"
          className={buttonVariants({ variant: "link", size: "touch", className: "px-2" })}
        >
          {t("manage")}
        </Link>
      </ChipGroup>
      {setInCollection.isError && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {t("bookSaveError")}
        </p>
      )}
    </section>
  );
}
