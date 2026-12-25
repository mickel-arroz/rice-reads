"use client";

import { useTranslations } from "next-intl";
import { toast } from "sonner";

import type es from "@/i18n/messages/es.json";

/** A message of the `Toasts` group of the catalogs. */
export type ToastKey = keyof (typeof es)["Toasts"];

/** A confirmation: its message and the values of its placeholders. */
export type ToastMessage = { key: ToastKey; values?: Record<string, string> };

/**
 * Confirms a saved change with a toast. The mutation hooks call it from their
 * own `onSuccess`, where the saved data's shape is known; that callback runs
 * even if the form that sent the change has already unmounted. Failures are
 * not toasted: each form shows its error next to the control.
 */
export function useConfirm(): (message: ToastMessage) => void {
  const t = useTranslations("Toasts");
  return ({ key, values }) => toast.success(t(key, values));
}
