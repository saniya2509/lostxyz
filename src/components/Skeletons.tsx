export function FeedSkeletonGrid() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5" aria-busy="true" aria-label="Loading items">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="soft-card overflow-hidden">
          <div className="aspect-[4/3] w-full bg-[#E6ECF2] skeleton-pulse" />
          <div className="p-4 space-y-3">
            <div className="h-5 w-3/4 rounded-lg bg-[#E6ECF2] skeleton-pulse" />
            <div className="h-3.5 w-1/2 rounded-lg bg-[#EEF2F6] skeleton-pulse" />
            <div className="pt-2 flex gap-2">
              <div className="h-11 flex-1 rounded-xl bg-[#EEF2F6] skeleton-pulse" />
              <div className="h-11 flex-1 rounded-xl bg-[#EEF2F6] skeleton-pulse" />
              <div className="h-11 flex-1 rounded-xl bg-[#EEF2F6] skeleton-pulse" />
              <div className="h-11 flex-1 rounded-xl bg-[#EEF2F6] skeleton-pulse" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function LatestStripSkeleton() {
  return (
    <div className="flex gap-3 overflow-hidden" aria-hidden="true">
      {Array.from({ length: 5 }).map((_, index) => (
        <div key={index} className="shrink-0 w-[132px]">
          <div className="h-[92px] w-[132px] rounded-[18px] bg-[#E6ECF2] skeleton-pulse" />
          <div className="mt-2 h-3 w-24 rounded bg-[#E6ECF2] skeleton-pulse" />
        </div>
      ))}
    </div>
  );
}
