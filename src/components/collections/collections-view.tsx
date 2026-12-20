"use client";

import { useQuery } from "@tanstack/react-query";
import { Library, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useId, useState, type FormEvent } from "react";

import { EmptyState } from "@/components/layout/empty-state";
import { useOfflineGuard } from "@/components/offline/offline-guard";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/lib/api-client";
import { bookFiltersToSearchParams } from "@/shared/book-filters";
import { collectionInputSchema, collectionLimits, type Collection } from "@/shared/collections";

import { collectionsQuery, useCreateCollection, useDeleteCollection, useRenameCollection } from "./collection-queries";
import { SpineStack } from "./spine-stack";

/** The user's collections: create one, and open, rename or delete each. */
export function CollectionsView() {
  const t = useTranslations("Collections");
  const { data: collections, isPending, isError, refetch } = useQuery(collectionsQuery());

  return (
    <div className="flex flex-col gap-6">
      <CreateCollectionForm />
      {isPending ? (
        <p role="status" className="text-muted-foreground">
          {t("loading")}
        </p>
      ) : isError && !collections ? (
        <div role="alert" className="flex flex-col items-start gap-3">
          <p>{t("loadError")}</p>
          <Button variant="outline" size="touch" onClick={() => refetch()}>
            {t("retry")}
          </Button>
        </div>
      ) : collections.length === 0 ? (
        <NoCollections />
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
      )}
    </div>
  );
}

/** What went wrong saving a name, as a message key. */
type NameError = "nameRequired" | "nameTooLong" | "nameTaken" | "saveError";

function nameError(name: string): NameError | null {
  if (collectionInputSchema.safeParse({ name }).success) return null;
  return name.trim() ? "nameTooLong" : "nameRequired";
}

function saveErrorOf(error: unknown): NameError {
  return error instanceof ApiError && error.code === "COLLECTION_NAME_TAKEN" ? "nameTaken" : "saveError";
}

function CreateCollectionForm() {
  const t = useTranslations("Collections");
  const id = useId();
  const [name, setName] = useState("");
  const [error, setError] = useState<NameError | null>(null);
  const create = useCreateCollection();
  const { offline, offlineProps } = useOfflineGuard();

  function submit(event: FormEvent) {
    event.preventDefault();
    const invalid = nameError(name);
    if (invalid) return setError(invalid);
    create.mutate(
      { name: name.trim() },
      {
        onSuccess: () => {
          setName("");
          setError(null);
        },
        onError: (failure) => setError(saveErrorOf(failure)),
      },
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-2">
      <Label htmlFor={id}>{t("newName")}</Label>
      <div className="flex gap-2">
        <Input
          id={id}
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setError(null);
          }}
          placeholder={t("newNamePlaceholder")}
          autoComplete="off"
          className="flex-1"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <Button type="submit" size="touch" disabled={offline || create.isPending} {...offlineProps}>
          <Plus aria-hidden />
          {t("create")}
        </Button>
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
          {t(error, { max: collectionLimits.name })}
        </p>
      )}
    </form>
  );
}

function CollectionRow({ collection }: { collection: Collection }) {
  const t = useTranslations("Collections");
  const href = `/library?${bookFiltersToSearchParams({ collections: [collection.id] })}`;

  return (
    <div className="flex items-center gap-4 py-3">
      <SpineStack seed={collection.id} count={collection.bookCount} />
      <Link href={href} className="group flex min-h-11 min-w-0 flex-1 flex-col justify-center rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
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
  const { offline, offlineProps } = useOfflineGuard();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon-touch"
            disabled={offline}
            {...offlineProps}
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
  const id = useId();
  const [name, setName] = useState(collection.name);
  const [error, setError] = useState<NameError | null>(null);
  const rename = useRenameCollection(collection.id);
  const { offline, offlineProps } = useOfflineGuard();

  function submit(event: FormEvent) {
    event.preventDefault();
    const invalid = nameError(name);
    if (invalid) return setError(invalid);
    rename.mutate({ name: name.trim() }, { onSuccess: onDone, onError: (failure) => setError(saveErrorOf(failure)) });
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor={id}>{t("name")}</Label>
        <Input
          id={id}
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setError(null);
          }}
          autoComplete="off"
          autoFocus
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        {error && (
          <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
            {t(error, { max: collectionLimits.name })}
          </p>
        )}
      </div>
      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" size="touch" />}>{t("cancel")}</DialogClose>
        <Button type="submit" size="touch" disabled={offline || rename.isPending} {...offlineProps}>
          {t("save")}
        </Button>
      </DialogFooter>
    </form>
  );
}

function DeleteCollectionButton({ collection }: { collection: Collection }) {
  const t = useTranslations("Collections");
  const remove = useDeleteCollection(collection.id);
  const { offline, offlineProps } = useOfflineGuard();
  return (
    <AlertDialog onOpenChange={(open) => open && remove.reset()}>
      <AlertDialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon-touch"
            className="text-muted-foreground hover:text-destructive"
            disabled={offline}
            {...offlineProps}
            aria-label={t("deleteLabel", { name: collection.name })}
          />
        }
      >
        <Trash2 aria-hidden />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("deleteTitle", { name: collection.name })}</AlertDialogTitle>
          <AlertDialogDescription>{t("deleteBody", { count: collection.bookCount })}</AlertDialogDescription>
        </AlertDialogHeader>
        {remove.isError && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {t("deleteError")}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel size="touch">{t("cancel")}</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            size="touch"
            disabled={offline || remove.isPending}
            {...offlineProps}
            onClick={() => remove.mutate()}
          >
            {t("deleteConfirm")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function NoCollections() {
  const t = useTranslations("Collections");
  return <EmptyState icon={Library} title={t("emptyTitle")} body={t("emptyBody")} />;
}
