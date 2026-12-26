"use client";

import { useTranslations } from "next-intl";
import { Controller, useWatch, type Control, type UseFormRegister } from "react-hook-form";

import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { bookLimits, ownerships, readingStatuses, type LoanToError, type NewBook } from "@/shared/books";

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
  /** Why the loan's name is refused, if it is. */
  loanToError?: LoanToError | null;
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
            <Controller
              control={control}
              name="ownership"
              render={({ field: { ref, value, onChange, onBlur } }) => (
                <Select
                  {...field}
                  ref={ref}
                  className="w-full"
                  options={ownerships.map((option) => ({ value: option, label: status(`ownerships.${option}`) }))}
                  value={value}
                  onChange={onChange}
                  onBlur={onBlur}
                />
              )}
            />
          )}
        </FormField>
        {ownership !== "wanted" && (
          <FormField label={t("readingStatus")}>
            {(field) => (
              <Controller
                control={control}
                name="readingStatus"
                render={({ field: { ref, value, onChange, onBlur } }) => (
                  <Select
                    {...field}
                    ref={ref}
                    className="w-full"
                    options={readingStatuses.map((option) => ({ value: option, label: status(`readingStatuses.${option}`) }))}
                    value={value}
                    onChange={onChange}
                    onBlur={onBlur}
                  />
                )}
              />
            )}
          </FormField>
        )}
      </div>

      {ownership === "lent" && (
        // The loan hangs off the ownership with the same teal rule as a loan line.
        <div className="grid gap-4 border-l-2 border-accent-foreground/60 pl-4 sm:grid-cols-2">
          <FormField
            label={status("lendTo")}
            error={loanToError ? status(loanToError, { max: bookLimits.lentTo }) : undefined}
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
