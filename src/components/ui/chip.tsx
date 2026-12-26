import { Check } from "lucide-react";
import type { ReactNode } from "react";

/** A titled group of chips (a fieldset), with an optional hint after the title. */
export function ChipGroup({ legend, hint, children }: { legend: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-semibold">
        {legend}
        {hint && <span className="ml-2 font-normal text-muted-foreground">{hint}</span>}
      </legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

/**
 * A toggleable value: a real checkbox drawn as a pill. When it saves data
 * (not just a filter), spread the offline guard's props on it.
 */
export function Chip({
  checked,
  onChange,
  children,
  ...inputProps
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
  disabled?: boolean;
  "aria-describedby"?: string;
}) {
  return (
    <label className="relative inline-flex min-h-11 items-center gap-1.5 rounded-full border bg-card px-3.5 py-2 text-sm transition-colors has-enabled:hover:border-primary/60 has-enabled:hover:bg-muted has-checked:border-primary has-checked:bg-primary/10 has-checked:hover:bg-primary/20 has-checked:font-medium has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-disabled:opacity-50">
      <input
        type="checkbox"
        // Covers the whole pill, so a tap anywhere on it hits the checkbox itself.
        className="absolute inset-0 size-full cursor-pointer appearance-none rounded-full outline-none disabled:cursor-not-allowed"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        {...inputProps}
      />
      {checked && <Check aria-hidden className="size-4 text-primary" />}
      {children}
    </label>
  );
}
