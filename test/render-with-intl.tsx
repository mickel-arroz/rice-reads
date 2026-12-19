import { render, type RenderOptions } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactElement } from "react";

import type { Locale } from "@/i18n/locale";
import en from "@/i18n/messages/en.json";
import es from "@/i18n/messages/es.json";

const messages = { es, en } satisfies Record<Locale, unknown>;

/** Renders `ui` with the real message catalog of `locale` (Spanish by default). */
export function renderWithIntl(
  ui: ReactElement,
  { locale = "es", ...options }: { locale?: Locale } & RenderOptions = {},
) {
  return render(
    <NextIntlClientProvider locale={locale} messages={messages[locale]}>
      {ui}
    </NextIntlClientProvider>,
    options,
  );
}
