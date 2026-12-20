"use client";

import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";

import { useOfflineGuard } from "@/components/offline/offline-guard";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { collectionLimits } from "@/shared/collections";

import { useCreateCollection } from "./collection-queries";
import { useCollectionNameForm } from "./use-collection-name-form";

/** Creates an empty collection from a name, then clears the field for the next one. */
export function CreateCollectionForm() {
  const t = useTranslations("Collections");
  const create = useCreateCollection();
  const form = useCollectionNameForm(create, { onSaved: () => form.setName("") });
  const guard = useOfflineGuard();

  return (
    <form onSubmit={form.submit} noValidate>
      <FormField
        label={t("newName")}
        error={form.error ? t(form.error, { max: collectionLimits.name }) : undefined}
        errorRole="alert"
      >
        {(field) => (
          <div className="flex gap-2">
            <Input
              {...field}
              value={form.name}
              onChange={(event) => form.setName(event.target.value)}
              placeholder={t("newNamePlaceholder")}
              autoComplete="off"
              className="flex-1"
            />
            <Button type="submit" size="touch" {...guard(create.isPending)}>
              <Plus aria-hidden />
              {t("create")}
            </Button>
          </div>
        )}
      </FormField>
    </form>
  );
}
