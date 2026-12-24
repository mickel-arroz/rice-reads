"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Controller, useForm, useWatch, type FieldError } from "react-hook-form";
import { z } from "zod";

import { useOfflineGuard } from "@/components/offline/offline-guard";
import { Button, buttonVariants } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  bookLimits,
  loanToError,
  newBookSchema,
  ownerships,
  readingStatuses,
  type Book,
  type NewBook,
} from "@/shared/books";

import { BookStatusFields } from "./book-status-fields";
import { CategoryPicker } from "./category-picker";
import { localToday } from "./loan-dates";

/**
 * The form's own schema: the book's fields as the BFF validates them, plus
 * its status as the user sets it (both selects always hold a value, the loan
 * fields only count while "lent" is chosen). It outputs what the BFF takes,
 * following the rules of `applyStatusChange`: a wanted book sends no reading
 * status, and only a lent book sends a loan.
 */
const bookFormSchema = newBookSchema
  .omit({ readingStatus: true, ownership: true, loan: true })
  .extend({
    ownership: z.enum(ownerships),
    readingStatus: z.enum(readingStatuses),
    loanTo: z.string(),
    loanSince: z.string(),
  })
  .superRefine(({ ownership, loanTo }, context) => {
    const error = ownership === "lent" ? loanToError(loanTo) : null;
    if (error) context.addIssue({ code: "custom", path: ["loanTo"], message: error });
  })
  .transform(
    ({ loanTo, loanSince, ...book }): NewBook => ({
      ...book,
      readingStatus: book.ownership === "wanted" ? null : book.readingStatus,
      loan: book.ownership === "lent" ? { to: loanTo.trim(), since: loanSince || undefined } : null,
    }),
  );

/** What the form edits: every field filled in (blank description = none). */
export type BookFormValues = z.input<typeof bookFormSchema>;

/** A new book's form: no text yet, pending and in my library. */
export function emptyBookValues(): BookFormValues {
  return {
    title: "",
    author: "",
    description: "",
    categories: [],
    ownership: "owned",
    readingStatus: "pending",
    loanTo: "",
    loanSince: localToday(),
  };
}

/** The form's values for an existing book. */
export function bookFormValues({ title, author, description, categories, readingStatus, ownership, loan }: Book): BookFormValues {
  return {
    title,
    author,
    description: description ?? "",
    categories,
    ownership,
    readingStatus: readingStatus ?? "pending",
    loanTo: loan?.to ?? "",
    loanSince: loan?.since ?? localToday(),
  };
}

/**
 * The add and edit form of a book: its text, its status (ownership, reading
 * status and loan) and its categories, validated like the BFF does. `aside`
 * renders beside the fields from `sm` (above them on a phone) with the title
 * and author as typed: the new-book form puts its cover there.
 * `onSubmit` receives the parsed book and should throw if saving fails; the
 * form then shows a generic error and keeps what the user typed.
 */
export function BookForm({
  defaultValues,
  cancelHref,
  aside,
  onSubmit,
}: {
  defaultValues: BookFormValues;
  cancelHref: string;
  aside?: (typed: { title: string; author: string }) => ReactNode;
  onSubmit: (book: NewBook) => Promise<void>;
}) {
  const t = useTranslations("BookForm");
  const guard = useOfflineGuard();
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<BookFormValues, unknown, NewBook>({
    resolver: zodResolver(bookFormSchema),
    defaultValues,
  });
  const [title, author, loanTo] = useWatch({ control, name: ["title", "author", "loanTo"] });

  const submit = handleSubmit(async (book) => {
    try {
      await onSubmit(book);
    } catch {
      setError("root", { message: t("saveError") });
    }
  });

  const fields = (
    <div className="flex min-w-0 flex-1 flex-col gap-6">
      <FormField label={t("title")} error={textError(errors.title, "titleRequired", bookLimits.title)}>
        {(field) => <Input {...field} {...register("title")} autoComplete="off" />}
      </FormField>

      <FormField label={t("author")} error={textError(errors.author, "authorRequired", bookLimits.author)}>
        {(field) => <Input {...field} {...register("author")} autoComplete="off" />}
      </FormField>

      <BookStatusFields
        control={control}
        register={register}
        // The schema refused the name by `loanToError`'s rule; it re-runs as the user types.
        loanToError={errors.loanTo ? loanToError(loanTo) : null}
      />

      <FormField
        label={t("description")}
        optional={t("optional")}
        error={textError(errors.description, null, bookLimits.description)}
      >
        {(field) => <Textarea {...field} {...register("description")} rows={4} />}
      </FormField>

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

      <div className="flex flex-col-reverse gap-3 border-t pt-6 sm:flex-row sm:justify-end">
        <Link href={cancelHref} className={buttonVariants({ variant: "outline", size: "touch" })}>
          {t("cancel")}
        </Link>
        <Button type="submit" size="touch" {...guard(isSubmitting)}>
          {t("save")}
        </Button>
      </div>
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-8 sm:flex-row sm:items-start sm:gap-10">
      {aside ? (
        <>
          <div className="shrink-0 sm:sticky sm:top-6 sm:w-56">{aside({ title: title ?? "", author: author ?? "" })}</div>
          {fields}
        </>
      ) : (
        <div className="flex w-full max-w-2xl">{fields}</div>
      )}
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
