"use client";

import { Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";

import { cn } from "@/lib/utils";
import { starValues, type Stars as StarCount } from "@/shared/books";

const wholeStars = [1, 2, 3, 4, 5] as const;

/** The star number `position` of a rating: full, half or only its outline. */
function RatingStar({ position, stars, className }: { position: number; stars: number; className?: string }) {
  const filled = Math.min(Math.max(stars - position + 1, 0), 1);
  return (
    <span aria-hidden data-filled={filled} className={cn("relative block size-4", className)}>
      <Star className="size-full opacity-85" />
      {filled > 0 && <Star className={cn("absolute inset-0 size-full fill-current", filled < 1 && "[clip-path:inset(0_50%_0_0)]")} />}
    </span>
  );
}

/** A rating as stars, read aloud as "4.5 of 5 stars"; without one (null), five outlines. */
export function Stars({ stars, className }: { stars: StarCount | null; className?: string }) {
  const t = useTranslations("Rating");
  return (
    <span role="img" aria-label={stars ? t("stars", { count: stars }) : t("unrated")} className="inline-flex gap-0.5 text-gilt">
      {wholeStars.map((position) => (
        <RatingStar key={position} position={position} stars={stars ?? 0} className={className} />
      ))}
    </span>
  );
}

/**
 * Among other facts, each star takes 48 px (24 for each half, for the finger), or an even share of the
 * width where that doesn't fit. The margin keeps the first one, 24 px wide, in line with the text.
 */
const inlineCells = "[--cell:min(3rem,(100cqw-0.75rem)/4.5)] ml-[calc((1.5rem-var(--cell))/2)]";

/**
 * Picks from half a star to five: radio buttons over the halves of five stars,
 * so arrows and screen readers work. Choosing the chosen one again clears it.
 */
export function StarPicker({
  legend,
  value,
  error,
  onChange,
  inline = false,
  disabled,
  ...described
}: {
  legend: string;
  value: StarCount | null;
  error?: string;
  onChange: (stars: StarCount | null) => void;
  /** Smaller and with the legend only for screen readers, among other facts of the book. */
  inline?: boolean;
  disabled?: boolean;
  "aria-describedby"?: string;
}) {
  const t = useTranslations("Rating");
  const name = useId();
  const errorId = useId();
  // What the pointer is over, drawn before it is chosen.
  const [preview, setPreview] = useState<StarCount | null>(null);
  return (
    <fieldset disabled={disabled} className={inline ? "@container w-full" : undefined} {...described} aria-describedby={error ? errorId : described["aria-describedby"]}>
      <legend className={inline ? "sr-only" : "mb-1 text-sm font-medium"}>{legend}</legend>
      <div className={cn("flex w-fit text-gilt", inline ? inlineCells : "-ml-2")} onPointerLeave={() => setPreview(null)}>
        {wholeStars.map((position) => (
          <div key={position} className={cn("relative flex items-center justify-center", inline ? "h-11 w-(--cell)" : "size-12")}>
            <RatingStar position={position} stars={preview ?? value ?? 0} className={inline ? "size-6" : "size-8"} />
            {starValues
              .filter((stars) => Math.ceil(stars) === position)
              .map((stars) => (
                <input
                  key={stars}
                  type="radio"
                  name={name}
                  value={stars}
                  aria-label={t("stars", { count: stars })}
                  checked={value === stars}
                  onChange={() => onChange(stars)}
                  onClick={() => {
                    setPreview(null);
                    if (value === stars) onChange(null);
                  }}
                  onPointerEnter={(event) => event.pointerType === "mouse" && setPreview(stars)}
                  className={cn(
                    "absolute inset-y-0 w-1/2 cursor-pointer appearance-none rounded-lg outline-none hover:bg-primary/10 focus-visible:ring-3 focus-visible:ring-ring/50",
                    stars < position ? "left-0" : "right-0",
                  )}
                />
              ))}
          </div>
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
