import { House } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { NoticePage } from "@/components/layout/notice-page";
import { buttonVariants } from "@/components/ui/button";
import { titled } from "@/i18n/page-title";

import ClientLayout from "./(client)/layout";

export const generateMetadata = titled("NotFound.title");

/** Any address without a page of its own. It isn't in `(client)`, so it brings the app's frame itself. */
export default function NotFound() {
  const t = useTranslations("NotFound");
  return (
    <ClientLayout params={Promise.resolve({})}>
      <NoticePage title={t("title")} body={t("body")}>
        <Link href="/" className={buttonVariants({ size: "touch" })}>
          <House aria-hidden />
          {t("home")}
        </Link>
      </NoticePage>
    </ClientLayout>
  );
}
