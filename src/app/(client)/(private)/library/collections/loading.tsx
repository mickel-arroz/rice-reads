import { LibrarySubpage } from "@/components/books/library-subpage";
import { CollectionsSkeleton } from "@/components/collections/collections-view";
import { PageHeaderSkeleton } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <LibrarySubpage>
      <PageHeaderSkeleton />
      <Skeleton className="h-11 w-full max-w-md rounded-lg" />
      <CollectionsSkeleton />
    </LibrarySubpage>
  );
}
