"use client";

import { Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { ConfirmDestructive } from "@/components/layout/confirm-destructive";
import { useOfflineGuard } from "@/components/offline/offline-guard";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { bookFiltersToSearchParams } from "@/shared/book-filters";
import { collectionLimits, type Collection } from "@/shared/collections";

import { useDeleteCollection, useRenameCollection } from "./collection-queries";
import { SpineStack } from "./spine-stack";
import { useCollectionNameForm } from "./use-collection-name-form";

/** One collection on its shelf: open it (the library filtered by it), rename it or delete it. */
export function CollectionRow({ collection }: { collection: Collection }) {
  const t = useTranslations("Collections");
  const href = `/library?${bookFiltersToSearchParams({ collections: [collection.id] })}`;

  return (
    <div className="flex items-center gap-4 py-3">
      <SpineStack seed={collection.id} count={collection.bookCount} />
      <Link
        href={href}
        className="group flex min-h-11 min-w-0 flex-1 flex-col justify-center rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="line-clamp-2 font-heading text-lg leading-snug font-semibold break-words underline-offset-4 group-hover:underline">
          {collection.name}
        </span>
        <span className="text-sm text-muted-foreground tabular-nums">{t("books", { count: collection.bookCount })}</span>
      </Link>
      <RenameCollectionButton collection={collection} />
      <DeleteCollectionButton collection={collection} />
    </div>
  );
}

function RenameCollectionButton({ collection }: { collection: Collection }) {
  const t = useTranslations("Collections");
  const [open, setOpen] = useState(false);
  const guard = useOfflineGuard();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon-touch"
            {...guard()}
            aria-label={t("renameLabel", { name: collection.name })}
          />
        }
      >
        <Pencil aria-hidden />
      </DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{t("renameTitle")}</DialogTitle>
        </DialogHeader>
        {/* Mounted only while open, so every opening starts from the current name. */}
        {open && <RenameForm collection={collection} onDone={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function RenameForm({ collection, onDone }: { collection: Collection; onDone: () => void }) {
  const t = useTranslations("Collections");
  const rename = useRenameCollection(collection.id);
  const form = useCollectionNameForm(rename, { initialName: collection.name, onSaved: onDone });
  const guard = useOfflineGuard();

  return (
    <form onSubmit={form.submit} noValidate className="flex flex-col gap-4">
      <FormField
        label={t("name")}
        error={form.error ? t(form.error, { max: collectionLimits.name }) : undefined}
        errorRole="alert"
      >
        {(field) => (
          <Input
            {...field}
            value={form.name}
            onChange={(event) => form.setName(event.target.value)}
            autoComplete="off"
            autoFocus
          />
        )}
      </FormField>
      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" size="touch" />}>{t("cancel")}</DialogClose>
        <Button type="submit" size="touch" {...guard(rename.isPending)}>
          {t("save")}
        </Button>
      </DialogFooter>
    </form>
  );
}

function DeleteCollectionButton({ collection }: { collection: Collection }) {
  const t = useTranslations("Collections");
  const remove = useDeleteCollection(collection.id);
  return (
    <ConfirmDestructive
      trigger={
        <Button
          variant="ghost"
          size="icon-touch"
          className="text-muted-foreground hover:text-destructive"
          aria-label={t("deleteLabel", { name: collection.name })}
        />
      }
      triggerContent={<Trash2 aria-hidden />}
      title={t("deleteTitle", { name: collection.name })}
      body={t("deleteBody", { count: collection.bookCount })}
      cancel={t("cancel")}
      confirm={t("deleteConfirm")}
      errorText={t("deleteError")}
      mutation={remove}
      onConfirm={() => remove.mutate()}
    />
  );
}
