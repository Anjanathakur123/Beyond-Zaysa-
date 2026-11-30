import { Container } from "./SectionHeading";
import { Skeleton } from "./Skeletons";

/**
 * Full-page loading state, shown in place of a whole page until all of its content is ready (pages don't stream
 * section by section). Each page wraps itself in one Suspense boundary with this fallback. There is deliberately no app/loading.tsx:
 * it would also wrap the blocking routes ([...path], author) and turn their 404s into 200s. min-h-screen keeps the footer below the fold while loading.
 */
export function PageSkeleton() {
  return (
    <main id="main" aria-busy="true" className="min-h-screen flex-1 bg-hz-page">
      <span className="sr-only" role="status">
        लोड हो रहा है…
      </span>
      <Container className="pb-16 pt-6 md:pt-10">
        <div aria-hidden className="flex flex-col gap-10">
        <div className="flex flex-wrap gap-6">
          <Skeleton className="aspect-[4/5] min-w-0 flex-[2_1_520px] rounded-2xl md:aspect-[16/10]" />
          <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-6">
            <Skeleton className="aspect-video flex-1 rounded-2xl" />
            <Skeleton className="aspect-video flex-1 rounded-2xl" />
          </div>
        </div>
        <div className="flex flex-col gap-5">
          <Skeleton className="h-8 w-48" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-[150px] rounded-2xl md:h-[200px]" />
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-5">
          <Skeleton className="h-8 w-56" />
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-[260px] rounded-2xl" />
            ))}
          </div>
        </div>
        </div>
      </Container>
    </main>
  );
}
