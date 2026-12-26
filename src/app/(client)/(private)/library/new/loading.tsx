import { LibrarySubpage } from "@/components/books/library-subpage";
import { PageHeaderSkeleton } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <LibrarySubpage>
      <PageHeaderSkeleton lead={false} />
      <div className="flex flex-col gap-6 sm:flex-row sm:gap-8">
        <Skeleton className="aspect-2/3 w-40 shrink-0 self-center rounded-cover sm:w-44 sm:self-start" />
        <div className="flex flex-1 flex-col gap-6">
          {[0, 90, 180].map((delay) => (
            <div key={delay} className="flex flex-col gap-2">
              <Skeleton delay={delay} className="h-4 w-20" />
              <Skeleton delay={delay} className="h-11 w-full rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    </LibrarySubpage>
  );
}
