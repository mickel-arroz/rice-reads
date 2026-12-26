"use client";

import { House, RotateCw } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect } from "react";

import { Button, buttonVariants } from "@/components/ui/button";

import { NoticePage } from "./notice-page";

/** What an `error.tsx` shows when a page breaks: try it again, or leave it. */
export function UnexpectedError({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations("UnexpectedError");
  useEffect(() => {
    console.error("[page]", error);
  }, [error]);
  return (
    <div role="alert">
      <NoticePage title={t("title")} body={t("body")}>
        <Button size="touch" onClick={() => retry()}>
          <RotateCw aria-hidden />
          {t("retry")}
        </Button>
        <Link href="/" className={buttonVariants({ variant: "outline", size: "touch" })}>
          <House aria-hidden />
          {t("home")}
        </Link>
      </NoticePage>
    </div>
  );
}
