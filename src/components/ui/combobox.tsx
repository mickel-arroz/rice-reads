"use client";

import { Combobox as ComboboxPrimitive } from "@base-ui/react/combobox";
import { cn } from "cn";
import { Check, ChevronDown, X } from "lucide-react";

import { normalizeText } from "@/shared/text";

import { popupClass, popupItemClass } from "./popup";
import { Skeleton } from "./skeleton";

const buttonClass =
  "flex h-full w-10 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50";

/** Every word typed, anywhere in the option, ignoring case and accents. */
function matches(option: string, query: string): boolean {
  const text = normalizeText(option);
  return normalizeText(query)
    .split(/\s+/)
    .every((word) => text.includes(word));
}

/**
 * A drop-down list the reader can type in to find an option. `value` is the
 * chosen option, null for none; the text goes back to it when they leave
 * without choosing. Label it with the `id` or with a `<label>` around it.
 */
export function Combobox({
  options,
  value,
  onChange,
  placeholder,
  emptyText,
  clearLabel,
  openLabel,
  className,
  id,
  loading = false,
}: {
  options: readonly string[];
  value: string | null;
  onChange: (value: string | null) => void;
  placeholder?: string;
  /** What the list says when nothing matches. */
  emptyText: string;
  clearLabel: string;
  openLabel: string;
  className?: string;
  id?: string;
  /** The options are on their way: the list shows their shape. */
  loading?: boolean;
}) {
  return (
    <ComboboxPrimitive.Root items={options} value={value} onValueChange={onChange} filter={matches} autoHighlight>
      <ComboboxPrimitive.InputGroup
        className={cn(
          "flex h-11 items-center rounded-lg border border-input bg-card pr-0.5 transition-colors hover:border-primary/60 has-[input:focus-visible]:border-ring has-[input:focus-visible]:ring-3 has-[input:focus-visible]:ring-ring/50 dark:bg-input/30",
          className,
        )}
      >
        <ComboboxPrimitive.Input
          id={id}
          placeholder={placeholder}
          className="h-full min-w-0 flex-1 bg-transparent pl-3 text-base font-medium text-ellipsis outline-none placeholder:font-normal placeholder:text-muted-foreground"
        />
        <ComboboxPrimitive.Clear aria-label={clearLabel} className={buttonClass}>
          <X aria-hidden className="size-4" />
        </ComboboxPrimitive.Clear>
        <ComboboxPrimitive.Trigger aria-label={openLabel} className={buttonClass}>
          <ChevronDown aria-hidden className="size-4" />
        </ComboboxPrimitive.Trigger>
      </ComboboxPrimitive.InputGroup>
      <ComboboxPrimitive.Portal>
        <ComboboxPrimitive.Positioner sideOffset={6} collisionPadding={12} className="z-50">
          <ComboboxPrimitive.Popup
            className={cn(popupClass, "flex max-h-[min(18rem,var(--available-height))] w-(--anchor-width) flex-col overflow-hidden rounded-xl")}
          >
            <ComboboxPrimitive.Empty className="px-4 py-3 text-sm text-muted-foreground empty:hidden">
              {loading ? (
                <span className="flex flex-col gap-4 py-1">
                  {["w-3/5", "w-4/5", "w-1/2"].map((width) => (
                    <Skeleton key={width} className={`h-4 ${width}`} />
                  ))}
                </span>
              ) : (
                emptyText
              )}
            </ComboboxPrimitive.Empty>
            <ComboboxPrimitive.List className="overflow-y-auto overscroll-contain p-1.5 empty:hidden">
              {(option: string) => (
                <ComboboxPrimitive.Item
                  key={option}
                  value={option}
                  className={cn(popupItemClass, "data-selected:font-medium data-selected:text-primary")}
                >
                  {option}
                  <ComboboxPrimitive.ItemIndicator>
                    <Check aria-hidden className="size-4" />
                  </ComboboxPrimitive.ItemIndicator>
                </ComboboxPrimitive.Item>
              )}
            </ComboboxPrimitive.List>
          </ComboboxPrimitive.Popup>
        </ComboboxPrimitive.Positioner>
      </ComboboxPrimitive.Portal>
    </ComboboxPrimitive.Root>
  );
}
