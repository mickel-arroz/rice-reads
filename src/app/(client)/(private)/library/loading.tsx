import { LibrarySkeleton } from "@/components/books/library-view";
import { PageHeaderSkeleton } from "@/components/layout/page-header";

export default function Loading() {
  return (
    <div className="mx-auto flex w-full max-w-[76rem] flex-col gap-6">
      <PageHeaderSkeleton />
      <LibrarySkeleton />
    </div>
  );
}
