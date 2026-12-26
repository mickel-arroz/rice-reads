import { NewBook } from "@/components/books/book-editors";
import { titled } from "@/i18n/page-title";
import { requireUser } from "@/lib/current-user";

export const instant = false;

export const generateMetadata = titled("BookForm.newTitle");

export default async function NewBookPage() {
  await requireUser();
  return <NewBook />;
}
