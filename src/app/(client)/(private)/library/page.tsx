import { getTranslations } from "next-intl/server";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { requireUser } from "@/lib/current-user";

// Private pages read the session before rendering, so they block on the server.
export const instant = false;

// The library itself arrives with the books ticket; for now it greets the user.
export default async function LibraryPage() {
  const [user, t] = await Promise.all([requireUser(), getTranslations("Library")]);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 py-6 md:py-12">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("title")}</h1>
      <p className="text-muted-foreground">{t("greeting", { name: user.name })}</p>
      <div>
        <SignOutButton />
      </div>
    </div>
  );
}
