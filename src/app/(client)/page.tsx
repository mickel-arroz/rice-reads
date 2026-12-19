import { BookMarked, Library, Sparkles, SquareLibrary } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { buttonVariants } from "@/components/ui/button";

const features = [
  { key: "catalog", icon: Library },
  { key: "track", icon: BookMarked },
  { key: "collections", icon: SquareLibrary },
  { key: "recommendations", icon: Sparkles },
] as const;

export default function Home() {
  const t = useTranslations("Landing");

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-12 py-6 md:py-12">
      <section className="flex flex-col items-center gap-5 text-center">
        <h1 className="font-heading text-4xl font-semibold tracking-tight text-primary md:text-5xl">
          Rice Reads
        </h1>
        <p className="text-xl font-medium text-balance">{t("title")}</p>
        <p className="max-w-xl text-pretty text-muted-foreground">{t("lead")}</p>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Link href="/register" className={buttonVariants({ size: "touch" })}>
            {t("register")}
          </Link>
          <Link href="/login" className={buttonVariants({ size: "touch", variant: "secondary" })}>
            {t("login")}
          </Link>
        </div>
      </section>

      <section aria-labelledby="features-title" className="flex flex-col gap-4">
        <h2 id="features-title" className="font-heading text-xl font-semibold">
          {t("featuresTitle")}
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {features.map(({ key, icon: Icon }) => (
            <li key={key} className="flex gap-3 rounded-xl border bg-card p-4 text-card-foreground">
              <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
              <div className="flex flex-col gap-1">
                <h3 className="font-medium">{t(`features.${key}.title`)}</h3>
                <p className="text-sm text-muted-foreground">{t(`features.${key}.body`)}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
