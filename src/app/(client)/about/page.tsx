import { ArrowUpRight, Globe } from "lucide-react";
import { useTranslations } from "next-intl";

import { GitHubIcon, LinkedInIcon } from "@/components/icons/brand-icons";
import { textLink } from "@/components/ui/text-link";

const projectUrl = "https://github.com/mickel-arroz/rice-reads";

const authorLinks = [
  { key: "github", href: "https://github.com/mickel-arroz", icon: GitHubIcon },
  { key: "linkedin", href: "https://www.linkedin.com/in/mickel-arroz", icon: LinkedInIcon },
  { key: "portfolio", href: "https://portfolio-mickel-arroz.vercel.app/", icon: Globe },
] as const;

export default function About() {
  const t = useTranslations("About");

  return (
    <article className="mx-auto flex w-full max-w-2xl flex-col gap-12 md:py-6">
      <header className="flex flex-col gap-4">
        <h1 className="font-heading text-[2.25rem] leading-[1.05] font-semibold tracking-[-0.025em] md:text-[3.25rem]">
          {t("title")}
        </h1>
        <p className="font-heading text-xl leading-relaxed text-pretty text-muted-foreground md:text-2xl">
          {t("project")}
        </p>
      </header>

      <section aria-labelledby="project-title" className="flex flex-col gap-4 border-t pt-8">
        <h2 id="project-title" className="font-heading text-2xl font-semibold tracking-tight">
          {t("projectTitle")}
        </h2>
        <p className="text-lg leading-relaxed text-pretty">{t("projectBody")}</p>
        <p className="text-lg leading-relaxed text-pretty">
          {t.rich("projectBuild", {
            code: (label) => (
              <a
                href={projectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={textLink({ tone: "accent" })}
              >
                {label}
              </a>
            ),
          })}
        </p>
      </section>

      <section aria-labelledby="author-title" className="flex flex-col gap-4 border-t pt-8">
        <h2 id="author-title" className="font-heading text-2xl font-semibold tracking-tight">
          {t("authorTitle")}
        </h2>
        <p className="text-lg leading-relaxed text-pretty">{t("bio")}</p>
        <p className="text-lg leading-relaxed text-pretty">{t("work")}</p>
        <p className="text-lg leading-relaxed text-pretty">{t("background")}</p>
      </section>

      <section aria-labelledby="links-title" className="flex flex-col gap-3 border-t pt-8">
        <h2 id="links-title" className="font-heading text-2xl font-semibold tracking-tight">
          {t("linksTitle")}
        </h2>
        <ul className="flex flex-col">
          {authorLinks.map(({ key, href, icon: Icon }) => (
            <li key={key} className="border-b last:border-b-0">
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex min-h-14 items-center gap-4 rounded-lg px-1 font-medium transition-colors outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <Icon className="size-5 shrink-0" />
                <span className="flex-1">{t(key)}</span>
                <ArrowUpRight
                  aria-hidden
                  className="size-5 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                />
              </a>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
