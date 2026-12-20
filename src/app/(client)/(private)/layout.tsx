import { MutationToasts } from "@/components/query/mutation-toasts";
import { QueryProvider } from "@/components/query/query-provider";
import { requireUser } from "@/lib/current-user";

// Reads the session before rendering (to redirect), so it blocks on the server
// instead of streaming from an instant shell.
export const instant = false;

/**
 * Every page in this group requires a session: without one, it redirects to
 * the login. Pages still call `requireUser()` themselves, because a layout
 * doesn't re-render on client-side navigation. Private pages read their data
 * from the BFF with TanStack Query (`QueryProvider`), saved on the device for this user.
 */
export default async function PrivateLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  return (
    <QueryProvider userId={user.id}>
      <MutationToasts />
      {children}
    </QueryProvider>
  );
}
