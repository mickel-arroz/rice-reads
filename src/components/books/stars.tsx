"use client";

import { Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId } from "react";

import { cn } from "@/lib/utils";
import { starValues, type Stars as StarCount } from "@/shared/books";

/** A rating as stars, read aloud as "4 of 5 stars". */
export function Stars({ stars, className }: { stars: StarCount; className?: string }) {
  const t = useTranslations("Rating");
  return (
    <span role="img" aria-label={t("stars", { count: stars })} className={cn("inline-flex gap-0.5 text-primary", className)}>
      {starValues.map((value) => (
        <Star key={value} aria-hidden className={cn("size-4", value <= stars ? "fill-current" : "opacity-45")} />
      ))}
    </span>
  );
}

/** Picks one to five stars: radio buttons drawn as stars, so arrows and screen readers work. */
export function StarPicker({
  legend,
  value,
  error,
  onChange,
}: {
  legend: string;
  value: StarCount | null;
  error?: string;
  onChange: (stars: StarCount) => void;
}) {
  const t = useTranslations("Rating");
  const name = useId();
  const errorId = useId();
  return (
    <fieldset aria-describedby={error ? errorId : undefined}>
      <legend className="mb-1 text-sm font-medium">{legend}</legend>
      <div className="-ml-2 flex">
        {starValues.map((stars) => (
          <label
            key={stars}
            className="relative flex size-12 items-center justify-center rounded-lg text-primary has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
          >
            <input
              type="radio"
              name={name}
              value={stars}
              checked={value === stars}
              onChange={() => onChange(stars)}
              className="absolute inset-0 size-full cursor-pointer appearance-none rounded-lg outline-none"
            />
            <Star
              aria-hidden
              className={cn("size-7 transition-colors", value !== null && stars <= value ? "fill-current" : "opacity-60")}
            />
            <span className="sr-only">{t("stars", { count: stars })}</span>
          </label>
        ))}
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}
