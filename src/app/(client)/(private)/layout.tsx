import { BookPanel } from "@/components/books/book-panel";
import { RatingPrompt } from "@/components/books/rating-prompt";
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
 * A book opens in a panel over any of them.
 */
export default async function PrivateLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  return (
    <QueryProvider userId={user.id}>
      <RatingPrompt>
        {children}
        <BookPanel />
      </RatingPrompt>
    </QueryProvider>
  );
}
