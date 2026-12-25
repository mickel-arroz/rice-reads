import type { Locale } from "@/i18n/locale";
import type messages from "@/i18n/messages/es.json";

// Types `useTranslations`/`getTranslations` keys and the locale against the
// Spanish catalog, the source of truth (a test keeps English in sync).
declare module "next-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof messages;
  }
}
