import { EditBook } from "@/components/books/book-editors";
import { requireUser } from "@/lib/current-user";

export const instant = false;

export default async function EditBookPage({ params }: PageProps<"/library/[id]/edit">) {
  const [, { id }] = await Promise.all([requireUser(), params]);
  return <EditBook id={id} />;
}
