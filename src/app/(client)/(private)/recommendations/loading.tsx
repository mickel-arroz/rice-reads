import { PageHeaderSkeleton } from "@/components/layout/page-header";
import { IntroSkeleton } from "@/components/recommendations/recommendations-view";

export default function Loading() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
      <PageHeaderSkeleton />
      <IntroSkeleton />
    </div>
  );
}
