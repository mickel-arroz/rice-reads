import { PageHeaderSkeleton } from "@/components/layout/page-header";
import { pageClass } from "@/components/layout/page-width";
import { IntroSkeleton } from "@/components/recommendations/recommendations-view";

export default function Loading() {
  return (
    <div className={`${pageClass} gap-6`}>
      <PageHeaderSkeleton />
      <IntroSkeleton />
    </div>
  );
}
