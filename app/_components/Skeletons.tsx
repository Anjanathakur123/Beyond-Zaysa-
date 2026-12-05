const times = (n: number) => Array.from({ length: n }, (_, i) => i);

/**
 * One placeholder block. The fill is the site's rule colour (#EADFCB) and only the opacity pulses
 * (motion-safe), so reduced-motion readers get a calm static block. The 300ms delay and the "loading"
 * announcement live once on the whole-page skeleton (PageSkeleton.tsx), not here.
 */
export function Bone({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`block rounded-lg bg-hz-rule motion-safe:animate-pulse ${className}`} />;
}

/** Mirrors ArticleCard: same frame, 16:9 thumb, two title lines, two excerpt lines, date. */
function ArticleCardBones() {
  return (
    <div className="flex min-w-0 flex-col gap-2.5 rounded-2xl border border-hz-rule bg-white px-3 pb-5 pt-3">
      <Bone className="aspect-video rounded-xl" />
      <Bone className="h-5 w-full" />
      <Bone className="h-5 w-2/3" />
      <Bone className="h-4 w-full" />
      <Bone className="h-4 w-4/5" />
      <Bone className="h-3.5 w-24" />
    </div>
  );
}

export function ArticleGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      {times(9).map((i) => (
        <ArticleCardBones key={i} />
      ))}
    </div>
  );
}

/** Mirrors the /vrat-katha category cards: title row, three 48px link rows, footer row. */
export function VratCategoryCardsSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Bone className="h-8 w-48 md:h-9" />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {times(6).map((i) => (
          <div key={i} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-hz-rule bg-white">
            <div className="flex items-baseline justify-between gap-3 px-5 pb-3 pt-5">
              <Bone className="h-7 w-1/2" />
              <Bone className="h-4 w-16" />
            </div>
            {times(3).map((r) => (
              <div key={r} className="flex min-h-12 items-center border-t border-hz-rule px-5 py-2">
                <Bone className="h-5 w-4/5" />
              </div>
            ))}
            <div className="flex min-h-12 items-center border-t border-hz-rule px-5">
              <Bone className="h-4 w-1/3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Mirrors the /web-stories grid: 9:16 poster plus a two-line caption area. */
export function StoryGridSkeleton() {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(150px,100%),1fr))] gap-3 md:grid-cols-[repeat(auto-fill,minmax(200px,1fr))] md:gap-5">
      {times(10).map((i) => (
        <div key={i} className="flex flex-col overflow-hidden rounded-2xl border border-hz-rule bg-white">
          <Bone className="aspect-[9/16] rounded-none" />
          <div className="flex min-h-[calc(2.8em+1.25rem)] flex-col gap-2 px-3 py-2.5">
            <Bone className="h-4 w-full" />
            <Bone className="h-4 w-3/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Mirrors the /videos grid cards: 16:9 player and a two-line title. */
export function VideoGridSkeleton() {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(320px,100%),1fr))] gap-x-8 gap-y-9">
      {times(6).map((i) => (
        <div key={i} className="flex flex-col gap-2.5">
          <Bone className="aspect-video rounded-xl" />
          <Bone className="h-5 w-full" />
          <Bone className="h-5 w-2/3" />
        </div>
      ))}
    </div>
  );
}
