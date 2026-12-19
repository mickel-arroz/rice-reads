import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

import { LocaleSwitcher } from "./locale-switcher";
import { ThemeToggle } from "./theme-toggle";

/** The theme and language controls, grouped for every layout. */
export function Preferences({ className }: { className?: string }) {
  const t = useTranslations("Shell");

  return (
    <div role="group" aria-label={t("preferences")} className={cn("flex items-center gap-1", className)}>
      <ThemeToggle />
      <LocaleSwitcher />
    </div>
  );
}
