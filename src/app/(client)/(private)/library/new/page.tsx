import { NewBook } from "@/components/books/book-editors";
import { requireUser } from "@/lib/current-user";

export const instant = false;

export default async function NewBookPage() {
  await requireUser();
  return <NewBook />;
}
