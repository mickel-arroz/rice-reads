"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useId, type ReactNode } from "react";
import { Controller, useForm, type FieldError } from "react-hook-form";

import { useOfflineGuard } from "@/components/offline/offline-guard";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { bookLimits, newBookSchema, type NewBook, type NewBookInput } from "@/shared/books";

import { CategoryPicker } from "./category-picker";

/** What the form edits: every field filled in (blank description = none). */
export type BookFormValues = {
  title: string;
  author: string;
  description: string;
  categories: NonNullable<NewBookInput["categories"]>;
};

const emptyBook: BookFormValues = { title: "", author: "", description: "", categories: [] };

/**
 * The add and edit form of a book, validated with the same schema as the BFF.
 * `onSubmit` receives the parsed book and should throw if saving fails; the
 * form then shows a generic error and keeps what the user typed.
 */
export function BookForm({
  defaultValues = emptyBook,
  cancelHref,
  onSubmit,
}: {
  defaultValues?: BookFormValues;
  cancelHref: string;
  onSubmit: (book: NewBook) => Promise<void>;
}) {
  const t = useTranslations("BookForm");
  const { offline, offlineProps } = useOfflineGuard();
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<NewBookInput, unknown, NewBook>({
    resolver: zodResolver(newBookSchema),
    defaultValues,
  });

  const submit = handleSubmit(async (book) => {
    try {
      await onSubmit(book);
    } catch {
      setError("root", { message: t("saveError") });
    }
  });

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <Field label={t("title")} error={textError(errors.title, "titleRequired", bookLimits.title)}>
        {(field) => <Input {...field} {...register("title")} className="h-11" autoComplete="off" />}
      </Field>

      <Field label={t("author")} error={textError(errors.author, "authorRequired", bookLimits.author)}>
        {(field) => <Input {...field} {...register("author")} className="h-11" autoComplete="off" />}
      </Field>

      <Field
        label={t("description")}
        optional
        error={textError(errors.description, null, bookLimits.description)}
      >
        {(field) => <Textarea {...field} {...register("description")} rows={4} />}
      </Field>

      <Controller
        control={control}
        name="categories"
        render={({ field }) => <CategoryPicker value={field.value ?? []} onChange={field.onChange} />}
      />

      {errors.root && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {errors.root.message}
        </p>
      )}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link href={cancelHref} className={buttonVariants({ variant: "outline", size: "touch" })}>
          {t("cancel")}
        </Link>
        <Button type="submit" size="touch" disabled={isSubmitting || offline} {...offlineProps}>
          {t("save")}
        </Button>
      </div>
    </form>
  );

  /** The translated message of a text field's error, if any. */
  function textError(
    error: FieldError | undefined,
    requiredKey: "titleRequired" | "authorRequired" | null,
    max: number,
  ): string | undefined {
    if (!error) return undefined;
    if (error.type === "too_big") return t("errors.tooLong", { max });
    return requiredKey ? t(`errors.${requiredKey}`) : undefined;
  }
}

/** A labelled control with its optional mark and error message, wired for screen readers. */
function Field({
  label,
  optional = false,
  error,
  children,
}: {
  label: string;
  optional?: boolean;
  error?: string;
  children: (field: { id: string; "aria-invalid"?: true; "aria-describedby"?: string }) => ReactNode;
}) {
  const t = useTranslations("BookForm");
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>
        {label}
        {optional && <span className="font-normal text-muted-foreground">({t("optional")})</span>}
      </Label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": error ? errorId : undefined })}
      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
