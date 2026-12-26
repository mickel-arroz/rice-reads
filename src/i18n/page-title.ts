import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

type Translate = Awaited<ReturnType<typeof getTranslations<never>>>;

/** A page's `generateMetadata` with its title, a key of the messages. The root layout adds the app's name. */
export function titled(key: Parameters<Translate>[0]) {
  return async (): Promise<Metadata> => ({ title: (await getTranslations())(key) });
}
