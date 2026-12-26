import { cookies } from "next/headers";

import { AppShell } from "@/components/layout/app-shell";
import { LEAVES_COOKIE, leavesMode } from "@/components/layout/leaves-cookie";
import { getCurrentUser } from "@/lib/current-user";

export default async function ClientLayout({ children }: LayoutProps<"/">) {
  const [user, saved] = await Promise.all([getCurrentUser(), cookies()]);
  return (
    <AppShell signedIn={Boolean(user)} leaves={leavesMode(saved.get(LEAVES_COOKIE)?.value)}>
      {children}
    </AppShell>
  );
}
