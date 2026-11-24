import { Suspense } from "react";
import { Container } from "./_components/SectionHeading";
import { Newsletter } from "./_components/Newsletter";
import { Skeleton } from "./_components/Skeletons";
import {
  CategoryTiles,
  EditorsPicks,
  HomeNews,
  HomeWebStories,
  LeadStories,
  MostReadAndVideo,
  PanchangBand,
  Pillars,
  TrendingStrip,
} from "./_components/home/HomeSections";

/** A rounded box skeleton matching a boxed band section. */
function BandFallback({ className }: { className: string }) {
  return (
    <Container>
      <div aria-hidden className={`rounded-[20px] border border-hz-rule bg-hz-band ${className}`} />
    </Container>
  );
}

/** Home page, v2 card layout. Each section streams in on its own. */
export default function Home() {
  return (
    <main id="main" className="flex-1 bg-hz-page font-hz-text text-hz-ink">
      <Suspense
        fallback={
          <Container className="pt-4">
            <div aria-hidden className="min-h-12 rounded-3xl border border-hz-rule bg-white" />
          </Container>
        }
      >
        <TrendingStrip />
      </Suspense>

      <Suspense
        fallback={
          <Container className="pb-6 pt-4 md:pb-10 md:pt-6">
            <div aria-hidden className="flex flex-wrap gap-6">
              <Skeleton className="aspect-[4/5] min-w-0 flex-[2_1_520px] rounded-2xl md:aspect-[16/10]" />
              <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-6">
                <Skeleton className="aspect-video flex-1 rounded-2xl" />
                <Skeleton className="aspect-video flex-1 rounded-2xl" />
              </div>
            </div>
          </Container>
        }
      >
        <LeadStories />
      </Suspense>

      <Suspense fallback={<BandFallback className="h-[420px] md:h-[360px]" />}>
        <PanchangBand />
      </Suspense>

      <Suspense
        fallback={
          <Container className="py-8 md:py-14">
            <div aria-hidden className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-[150px] rounded-2xl md:h-[200px]" />
              ))}
            </div>
          </Container>
        }
      >
        <CategoryTiles />
      </Suspense>

      <Suspense
        fallback={
          <Container className="pb-8 md:pb-14">
            <div aria-hidden className="flex gap-4 overflow-hidden">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-80 w-45 shrink-0 rounded-2xl" />
              ))}
            </div>
          </Container>
        }
      >
        <HomeWebStories />
      </Suspense>

      <EditorsPicks />

      <Suspense fallback={<Container className="py-8 md:py-14"><Skeleton className="h-[560px] rounded-2xl" /></Container>}>
        <Pillars />
      </Suspense>

      <Suspense fallback={<BandFallback className="h-80" />}>
        <HomeNews />
      </Suspense>

      <Suspense fallback={<Container className="py-8 md:py-14"><Skeleton className="h-96 rounded-[20px]" /></Container>}>
        <MostReadAndVideo />
      </Suspense>

      <Newsletter />
    </main>
  );
}
