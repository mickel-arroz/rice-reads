import { LibrarySubpage } from "@/components/books/library-subpage";
import { LoansSkeleton } from "@/components/books/loans-view";
import { PageHeaderSkeleton } from "@/components/layout/page-header";

export default function Loading() {
  return (
    <LibrarySubpage>
      <PageHeaderSkeleton />
      <LoansSkeleton />
    </LibrarySubpage>
  );
}
