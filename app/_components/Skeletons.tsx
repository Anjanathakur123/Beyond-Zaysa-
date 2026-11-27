const pulse = "motion-safe:animate-pulse rounded-lg bg-bz-surface-2";

/** `as="span"` (rendered as a block) for placeholders inside text elements like <p>, where a <div> is invalid HTML. */
export function Skeleton({ className = "", as = "div" }: { className?: string; as?: "div" | "span" }) {
  if (as === "span") return <span aria-hidden className={`block ${pulse} ${className}`} />;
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

export function GridSkeleton({ count = 3, height = "h-64" }: { count?: number; height?: string }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-x-[27px] gap-y-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className={height} />
      ))}
    </div>
  );
}
