"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { toast } from "sonner";

/**
 * Confirms every successful change with a toast: a mutation names its message
 * in `meta.toast` (one place, like `meta.invalidates`). The message may use
 * `{title}` and `{name}`, read from the saved data or else from what was sent.
 * Failures are not toasted: each form shows its error next to the control.
 */
export function MutationToasts() {
  const queryClient = useQueryClient();
  const t = useTranslations("Toasts");

  useEffect(
    () =>
      queryClient.getMutationCache().subscribe((event) => {
        if (event.type !== "updated" || event.action.type !== "success") return;
        const { meta, state } = event.mutation;
        const key = typeof meta?.toast === "function" ? meta.toast(state.variables) : meta?.toast;
        if (!key) return;
        const saved = asRecord(event.action.data);
        const sent = asRecord(state.variables);
        toast.success(
          t(key, {
            title: String(saved.title ?? sent.title ?? ""),
            name: String(saved.name ?? sent.name ?? ""),
          }),
        );
      }),
    [queryClient, t],
  );

  return null;
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
}
