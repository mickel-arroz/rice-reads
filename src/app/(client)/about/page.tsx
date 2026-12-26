import { ArrowUpRight, Globe } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { GitHubIcon, LinkedInIcon } from "@/components/icons/brand-icons";
import { LeavesPicker } from "@/components/layout/leaves-picker";
import { PageHeader } from "@/components/layout/page-header";
import { pageClass } from "@/components/layout/page-width";
import { textLink } from "@/components/ui/text-link";
import { titled } from "@/i18n/page-title";

const projectUrl = "https://github.com/mickel-arroz/rice-reads";

const authorLinks = [
  { key: "github", href: "https://github.com/mickel-arroz", icon: GitHubIcon },
  { key: "linkedin", href: "https://www.linkedin.com/in/mickel-arroz", icon: LinkedInIcon },
  { key: "portfolio", href: "https://portfolio-mickel-arroz.vercel.app/", icon: Globe },
] as const;

// Its frame reads the session, so it blocks on the server instead of streaming from an instant shell.
export const instant = false;

export const generateMetadata = titled("Nav.about");

export default function About() {
  const t = useTranslations("About");

  return (
    <article className={`${pageClass} gap-6`}>
      <PageHeader title={t("title")} lead={t("project")} />

      <div className="flex flex-col gap-12">
        <AboutSection id="project" title={t("projectTitle")}>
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
        </AboutSection>

        <AboutSection id="author" title={t("authorTitle")}>
          <p className="text-lg leading-relaxed text-pretty">{t("bio")}</p>
          <p className="text-lg leading-relaxed text-pretty">{t("why")}</p>
          <p className="text-lg leading-relaxed text-pretty">{t("recommend")}</p>
        </AboutSection>

        <AboutSection id="links" title={t("linksTitle")}>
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
        </AboutSection>

        <AboutSection id="leaves" title={t("leavesTitle")}>
          <p className="text-lg leading-relaxed text-pretty">{t("leavesBody")}</p>
          <LeavesPicker legend={t("leavesTitle")} />
        </AboutSection>
      </div>
    </article>
  );
}

/** Its title over the text; on a wide screen beside it, so the page fills its width with readable lines. */
function AboutSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section
      aria-labelledby={`${id}-title`}
      className="flex flex-col gap-4 border-t pt-8 lg:grid lg:grid-cols-[1fr_2fr] lg:gap-16"
    >
      <h2 id={`${id}-title`} className="font-heading text-2xl font-semibold tracking-tight">
        {title}
      </h2>
      <div className="flex max-w-3xl flex-col gap-4">{children}</div>
    </section>
  );
}
