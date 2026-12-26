import { Library } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { NoticePage } from "@/components/layout/notice-page";
import { ReloadButton } from "@/components/offline/reload-button";
import { buttonVariants } from "@/components/ui/button";
import { titled } from "@/i18n/page-title";

export const generateMetadata = titled("Offline.title");

/**
 * What the service worker shows for a page opened offline that was never
 * visited (it precaches this one). Public and without data of its own.
 */
export default function OfflinePage() {
  const t = useTranslations("Offline");

  return (
    <NoticePage title={t("pageTitle")} body={t("pageBody")}>
      <Link href="/library" className={buttonVariants({ size: "touch" })}>
        <Library aria-hidden />
        {t("goToLibrary")}
      </Link>
      <ReloadButton>{t("retry")}</ReloadButton>
    </NoticePage>
  );
}
