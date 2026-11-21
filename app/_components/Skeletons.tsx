const pulse = "motion-safe:animate-pulse rounded-lg bg-bz-surface-2";

export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`${pulse} ${className}`} />;
}

export function TickerSkeleton() {
  return <div aria-hidden className="h-[46px] rounded-lg bg-white shadow-bz-card" />;
}

export function HeroSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-hidden>
      <Skeleton className="h-[360px] sm:h-[420px]" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-[183px]" />
        <Skeleton className="h-[183px]" />
      </div>
    </div>
  );
}

export function RailSkeleton() {
  return (
    <div className="flex gap-8 overflow-hidden px-1" aria-hidden>
      {Array.from({ length: 7 }).map((_, i) => (
        <Skeleton key={i} className="h-[243px] w-40 shrink-0" />
      ))}
    </div>
  );
}

export function VideosSkeleton() {
  return (
    <section aria-hidden className="bg-white py-10 lg:py-[60px]">
      <div className="mx-auto w-full max-w-[1332px] px-4">
        <div className="h-11" />
        <div className="mt-10 flex gap-5 overflow-hidden">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="aspect-video w-[80%] shrink-0 sm:w-[calc((100%-20px)/2)] lg:w-[calc((100%-60px)/4)]" />
          ))}
        </div>
      </div>
    </section>
  );
}

export function GridSkeleton({ count = 3, height = "h-64" }: { count?: number; height?: string }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-x-[27px] gap-y-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className={height} />
      ))}
    </div>
  );
}

export function ExploreGridSkeleton() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-[30px] md:grid-cols-2 lg:grid-cols-3" aria-hidden>
      {Array.from({ length: 3 }).map((_, i) => (
        <Skeleton key={i} className="h-[470px] rounded-2xl" />
      ))}
    </div>
  );
}
