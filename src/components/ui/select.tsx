"use client";

import { Select as SelectPrimitive } from "@base-ui/react/select";
import { cn } from "cn";
import { Check, ChevronDown, type LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";

import { popupClass, popupItemClass } from "./popup";

const variants = {
  field:
    "h-11 border border-input bg-card pr-2.5 pl-3 text-base hover:border-primary/60 hover:bg-muted focus-visible:border-ring aria-invalid:border-destructive dark:bg-input/30 dark:hover:bg-input/60",
  /** A line of text that opens: where several sit together and a box each would be too much. */
  quiet: "h-11 px-1.5 text-sm hover:bg-muted data-popup-open:bg-muted pointer-fine:h-9",
} as const;

/**
 * A choice among a few fixed options. Only the drop-down list differs from the
 * browser's: the keyboard and screen readers work the same. For a long list
 * use `Combobox`, which can be searched.
 */
export function Select<Value extends string>({
  options,
  value,
  onChange,
  disabled,
  variant = "field",
  icon: Icon,
  shown,
  marked = false,
  className,
  ...trigger
}: {
  options: readonly { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
  variant?: keyof typeof variants;
  icon?: LucideIcon;
  /** What the closed select says, if it can say more than the option's label. */
  shown?: string;
  /** Whether its value was just saved: the icon says so, once. */
  marked?: boolean;
} & Omit<ComponentProps<"button">, "value" | "onChange">) {
  return (
    <SelectPrimitive.Root
      items={options}
      value={value}
      onValueChange={(chosen) => chosen !== null && onChange(chosen)}
      disabled={disabled}
      modal={false}
    >
      <SelectPrimitive.Trigger
        {...trigger}
        data-slot="select"
        className={cn(
          "flex min-w-0 cursor-pointer items-center justify-between gap-2 rounded-lg text-left font-medium transition-colors outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50",
          variants[variant],
          className,
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          {Icon && <Icon key={value} aria-hidden className={cn("size-4 shrink-0 text-muted-foreground", marked && "animate-mark")} />}
          <SelectPrimitive.Value className="truncate">{shown}</SelectPrimitive.Value>
        </span>
        <SelectPrimitive.Icon className="shrink-0 text-muted-foreground transition-transform data-popup-open:rotate-180">
          <ChevronDown aria-hidden className="size-4" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Positioner alignItemWithTrigger={false} sideOffset={6} collisionPadding={12} className="z-50 outline-none">
          <SelectPrimitive.Popup
            className={cn(popupClass, "max-h-(--available-height) min-w-(--anchor-width) overflow-y-auto rounded-xl p-1.5")}
          >
            <SelectPrimitive.List>
              {options.map((option) => (
                <SelectPrimitive.Item
                  key={option.value}
                  value={option.value}
                  className={cn(popupItemClass, "data-selected:font-medium data-selected:text-primary")}
                >
                  <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                  <SelectPrimitive.ItemIndicator>
                    <Check aria-hidden className="size-4" />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.List>
          </SelectPrimitive.Popup>
        </SelectPrimitive.Positioner>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
