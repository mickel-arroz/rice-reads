import { redirect } from "next/navigation";

import { bookHref } from "@/components/books/book-panel-url";

export const instant = false;

/** A book's old address: it now opens in a panel over the library. */
export default async function BookPage({ params }: PageProps<"/library/[id]">) {
  const { id } = await params;
  redirect(bookHref(id));
}
