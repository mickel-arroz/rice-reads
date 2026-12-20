"use client";

import { cloneElement, type ReactElement, type ReactNode } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useOfflineGuard } from "@/components/offline/offline-guard";

/**
 * A destructive action that asks first: the trigger opens a confirmation with
 * what will happen, and the confirm button runs `onConfirm`. While it runs the
 * confirm button is disabled; if it fails, `errorText` shows in the dialog.
 * Offline, both the trigger and the confirm button are disabled.
 */
export function ConfirmDestructive({
  trigger,
  triggerContent,
  title,
  body,
  cancel,
  confirm,
  errorText,
  mutation,
  onConfirm,
}: {
  /** The trigger button (e.g. `<Button variant="destructive" size="touch" />`), without children. */
  trigger: ReactElement<Record<string, unknown>>;
  triggerContent: ReactNode;
  title: string;
  body: string;
  cancel: string;
  confirm: string;
  errorText: string;
  mutation: { isPending: boolean; isError: boolean; reset: () => void };
  onConfirm: () => void;
}) {
  const guard = useOfflineGuard();
  return (
    <AlertDialog onOpenChange={(open) => open && mutation.reset()}>
      <AlertDialogTrigger render={cloneElement(trigger, guard())}>
        {triggerContent}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{body}</AlertDialogDescription>
        </AlertDialogHeader>
        {mutation.isError && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {errorText}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel size="touch">{cancel}</AlertDialogCancel>
          <AlertDialogAction variant="destructive" size="touch" {...guard(mutation.isPending)} onClick={onConfirm}>
            {confirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
