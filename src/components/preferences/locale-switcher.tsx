"use client";

import { Languages } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";

import { Button } from "@/components/ui/button";
import { setLocale } from "@/i18n/actions";
import { type Locale, locales } from "@/i18n/locale";

/** Each language's name in that language, so users recognise their own. */
const localeNames: Record<Locale, string> = { es: "Español", en: "English" };

export function LocaleSwitcher() {
  const t = useTranslations("Language");
  const locale = useLocale();
  const [isPending, startTransition] = useTransition();
  const other = locales.find((candidate) => candidate !== locale) ?? locale;

  return (
    <Button
      variant="ghost"
      size="touch"
      className="px-3"
      aria-label={t("switchTo", { language: localeNames[other] })}
      disabled={isPending}
      onClick={() => startTransition(() => setLocale(other))}
    >
      <Languages />
      <span lang={other}>{localeNames[other]}</span>
    </Button>
  );
}
