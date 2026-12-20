"use client";

import { useId, type ReactNode } from "react";

import { Label } from "@/components/ui/label";

/** What a field's control spreads to be labelled, described and marked invalid. */
export type FieldControlProps = { id: string; "aria-invalid"?: true; "aria-describedby"?: string };

/**
 * A labelled control with its optional mark, hint and error message, wired for
 * screen readers: the control gets the id the label points at, and is
 * described by the hint and the error.
 */
export function FormField({
  label,
  optional,
  hint,
  error,
  errorRole,
  children,
}: {
  label: ReactNode;
  /** The "optional" mark, already translated; omitted for a required field. */
  optional?: string;
  hint?: string;
  error?: string;
  /** `alert` when the error appears after a submit rather than as the user types. */
  errorRole?: "alert";
  children: (control: FieldControlProps) => ReactNode;
}) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(" ") || undefined;
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>
        {label}
        {optional && <span className="font-normal text-muted-foreground">({optional})</span>}
      </Label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy })}
      {hint && (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role={errorRole} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
