import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { buttonVariants } from "@/components/ui/button";

/**
 * The width and the way back shared by the pages that hang from the library.
 * On a phone the way back is the bottom navigation, always in sight.
 */
export function LibrarySubpage({ children }: { children: ReactNode }) {
  const t = useTranslations("Library");
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <Link
        href="/library"
        className={buttonVariants({ variant: "ghost", className: "-ml-2 h-11 self-start max-md:hidden px-2 text-muted-foreground" })}
      >
        <ArrowLeft aria-hidden />
        {t("back")}
      </Link>
      {children}
    </div>
  );
}
