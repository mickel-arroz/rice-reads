import { useTranslations } from "next-intl";

/** Placeholder for a page whose feature ships in a later ticket. */
export function ComingSoon({ namespace }: { namespace: "Login" | "Register" }) {
  const t = useTranslations(namespace);

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-3 py-6 md:py-12">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("title")}</h1>
      <p className="text-muted-foreground">{t("comingSoon")}</p>
    </div>
  );
}
