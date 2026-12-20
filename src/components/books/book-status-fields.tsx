"use client";

import { useTranslations } from "next-intl";
import { useWatch, type Control, type UseFormRegister } from "react-hook-form";

import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { bookLimits, ownerships, readingStatuses, type NewBook } from "@/shared/books";

import type { BookFormValues } from "./book-form";
import { localToday } from "./loan-dates";

/**
 * A book's status in its form, following the domain rules as the user picks:
 * ownership first (it decides the rest), the reading status unless the book
 * is only wanted, and to whom and since when while it is lent.
 */
export function BookStatusFields({
  control,
  register,
  loanToError,
}: {
  control: Control<BookFormValues, unknown, NewBook>;
  register: UseFormRegister<BookFormValues>;
  /** The loan name's error, as a `BookStatus` message key. */
  loanToError?: string;
}) {
  const t = useTranslations("BookForm");
  const status = useTranslations("BookStatus");
  const ownership = useWatch({ control, name: "ownership" });

  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-4 font-heading text-lg font-semibold">{t("status")}</legend>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label={t("ownership")} hint={ownership === "wanted" ? t("wantedHint") : undefined}>
          {(field) => (
            <NativeSelect size="touch" className="w-full" {...field} {...register("ownership")}>
              {ownerships.map((value) => (
                <NativeSelectOption key={value} value={value}>
                  {status(`ownerships.${value}`)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          )}
        </FormField>
        {ownership !== "wanted" && (
          <FormField label={t("readingStatus")}>
            {(field) => (
              <NativeSelect size="touch" className="w-full" {...field} {...register("readingStatus")}>
                {readingStatuses.map((value) => (
                  <NativeSelectOption key={value} value={value}>
                    {status(`readingStatuses.${value}`)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            )}
          </FormField>
        )}
      </div>

      {ownership === "lent" && (
        // The loan hangs off the ownership with the same teal rule as a loan line.
        <div className="grid gap-4 border-l-2 border-accent-foreground/60 pl-4 sm:grid-cols-2">
          <FormField
            label={status("lendTo")}
            error={
              loanToError === "lendToRequired" || loanToError === "lendToTooLong"
                ? status(loanToError, { max: bookLimits.lentTo })
                : undefined
            }
          >
            {(field) => <Input {...field} {...register("loanTo")} autoComplete="off" />}
          </FormField>
          <FormField label={status("lendSince")}>
            {(field) => <Input {...field} {...register("loanSince")} type="date" max={localToday()} />}
          </FormField>
        </div>
      )}
    </fieldset>
  );
}
