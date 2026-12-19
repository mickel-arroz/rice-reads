import { Globe } from "lucide-react";
import { useTranslations } from "next-intl";

import { GitHubIcon, LinkedInIcon } from "@/components/icons/brand-icons";

const authorLinks = [
  { key: "github", href: "https://github.com/mickel-arroz", icon: GitHubIcon },
  { key: "linkedin", href: "https://www.linkedin.com/in/mickel-arroz", icon: LinkedInIcon },
  { key: "portfolio", href: "https://portfolio-mickel-arroz.vercel.app/", icon: Globe },
] as const;

export default function About() {
  const t = useTranslations("About");

  return (
    <article className="mx-auto flex w-full max-w-2xl flex-col gap-8 py-6 md:py-12">
      <header className="flex flex-col gap-3">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-pretty text-muted-foreground">{t("project")}</p>
      </header>

      <section aria-labelledby="author-title" className="flex flex-col gap-3">
        <h2 id="author-title" className="font-heading text-xl font-semibold">
          {t("authorTitle")}
        </h2>
        <p className="text-pretty">{t("bio")}</p>
      </section>

      <section aria-labelledby="links-title" className="flex flex-col gap-3">
        <h2 id="links-title" className="font-heading text-xl font-semibold">
          {t("linksTitle")}
        </h2>
        <ul className="flex flex-col gap-2 sm:flex-row">
          {authorLinks.map(({ key, href, icon: Icon }) => (
            <li key={key}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 items-center gap-3 rounded-lg border bg-card px-4 font-medium transition-colors hover:border-primary hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <Icon className="size-5 shrink-0" />
                {t(key)}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
