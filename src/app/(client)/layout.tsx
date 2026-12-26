import { AppShell } from "@/components/layout/app-shell";
import { getCurrentUser } from "@/lib/current-user";

export default async function ClientLayout({ children }: LayoutProps<"/">) {
  return <AppShell signedIn={Boolean(await getCurrentUser())}>{children}</AppShell>;
}
