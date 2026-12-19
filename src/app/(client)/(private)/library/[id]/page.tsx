import { BookDetail } from "@/components/books/book-detail";
import { requireUser } from "@/lib/current-user";

export const instant = false;

export default async function BookPage({ params }: PageProps<"/library/[id]">) {
  const [, { id }] = await Promise.all([requireUser(), params]);
  return <BookDetail id={id} />;
}
