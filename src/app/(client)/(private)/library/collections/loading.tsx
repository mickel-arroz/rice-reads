import { CollectionsSkeleton } from "@/components/collections/collections-view";
import { PageHeaderSkeleton } from "@/components/layout/page-header";
import { pageClass } from "@/components/layout/page-width";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className={`${pageClass} gap-6`}>
      <PageHeaderSkeleton />
      <Skeleton className="h-11 w-full max-w-md rounded-lg" />
      <CollectionsSkeleton />
    </div>
  );
}
