"use client";

import { Combobox as ComboboxPrimitive } from "@base-ui/react/combobox";
import { cn } from "cn";
import { ChevronDown, X } from "lucide-react";
import { useState } from "react";

import { normalizeText } from "@/shared/text";

import { CheckMark } from "./check-mark";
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
 * A drop-down list the reader can type in to find options and choose as many as
 * they want: it stays open while they do. Closed, it says what is chosen with
 * `summary`. Label it with the `id` or with a `<label>` around it.
 */
export function Combobox({
  options,
  value,
  onChange,
  placeholder,
  summary,
  emptyText,
  clearLabel,
  openLabel,
  className,
  id,
  loading = false,
}: {
  options: readonly string[];
  value: string[];
  onChange: (value: string[]) => void;
  /** What the field says with nothing chosen. */
  placeholder: string;
  /** What it says otherwise. */
  summary: string;
  /** What the list says when nothing matches. */
  emptyText: string;
  clearLabel: string;
  openLabel: string;
  className?: string;
  id?: string;
  /** The options are on their way: the list shows their shape. */
  loading?: boolean;
}) {
  const [text, setText] = useState("");
  return (
    <ComboboxPrimitive.Root
      multiple
      items={options}
      value={value}
      onValueChange={onChange}
      inputValue={text}
      onInputValueChange={setText}
      // Choosing something found by typing would close the list: it stays, ready to look for the next one.
      onOpenChange={(open, details) => {
        if (open || details.reason !== "item-press") return;
        details.cancel();
        setText("");
      }}
      filter={matches}
      autoHighlight
    >
      <ComboboxPrimitive.InputGroup
        className={cn(
          "flex h-11 items-center rounded-lg border border-input bg-card pr-0.5 transition-colors hover:border-primary/60 has-[input:focus-visible]:border-ring has-[input:focus-visible]:ring-3 has-[input:focus-visible]:ring-ring/50 dark:bg-input/30",
          className,
        )}
      >
        <ComboboxPrimitive.Input
          id={id}
          placeholder={value.length > 0 ? summary : placeholder}
          className={cn(
            "h-full min-w-0 flex-1 bg-transparent pl-3 text-base font-medium text-ellipsis outline-none pointer-fine:text-sm",
            value.length > 0
              ? "placeholder:text-foreground placeholder:opacity-100"
              : "placeholder:font-normal placeholder:text-muted-foreground",
          )}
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
                  className={cn(popupItemClass, "justify-start gap-2 px-2 text-sm data-selected:font-medium pointer-fine:min-h-9")}
                >
                  <CheckMark checked={value.includes(option)} />
                  {option}
                </ComboboxPrimitive.Item>
              )}
            </ComboboxPrimitive.List>
          </ComboboxPrimitive.Popup>
        </ComboboxPrimitive.Positioner>
      </ComboboxPrimitive.Portal>
    </ComboboxPrimitive.Root>
  );
}
