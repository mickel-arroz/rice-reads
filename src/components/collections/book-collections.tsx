"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Chip, ChipGroup } from "@/components/books/library-filters";
import { RequiresConnectionLink, useOfflineGuard } from "@/components/offline/offline-guard";
import { buttonVariants } from "@/components/ui/button";

import { collectionsQuery, useSetBookInCollection } from "./collection-queries";

/** On a book's page: the user's collections as toggles, to put the book in or take it out of each. */
export function BookCollections({ bookId }: { bookId: string }) {
  const t = useTranslations("Collections");
  const { data: collections } = useQuery(collectionsQuery());
  const setInCollection = useSetBookInCollection(bookId);
  const { offline, offlineProps } = useOfflineGuard();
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

  // Without collections loaded there is nothing to toggle; the page doesn't wait for them.
  if (!collections) return null;

  if (collections.length === 0) {
    return (
      <section className="flex flex-col gap-1">
        <h2 className="text-sm font-medium">{t("title")}</h2>
        <p className="text-sm text-muted-foreground">
          {t("bookNone")}{" "}
          <RequiresConnectionLink
            href="/library/collections"
            className="font-medium text-primary underline-offset-4 hover:underline"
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
            disabled={offline}
            {...offlineProps}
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
