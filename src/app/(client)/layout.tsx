import { AppShell } from "@/components/layout/app-shell";

export default function ClientLayout({ children }: LayoutProps<"/">) {
  return <AppShell>{children}</AppShell>;
}
