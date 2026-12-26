import { LibrarySkeleton } from "@/components/books/library-view";
import { PageHeaderSkeleton } from "@/components/layout/page-header";
import { pageClass } from "@/components/layout/page-width";

export default function Loading() {
  return (
    <div className={`${pageClass} gap-6`}>
      <PageHeaderSkeleton />
      <LibrarySkeleton />
    </div>
  );
}
