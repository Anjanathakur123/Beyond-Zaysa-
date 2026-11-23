import { Suspense } from "react";
import { Ticker } from "./_components/Ticker";
import { HeroPosts, PanchangCard, UpcomingVrat } from "./_components/Hero";
import { WebStoriesRail } from "./_components/WebStories";
import { Jaane } from "./_components/Jaane";
import { LatestNews } from "./_components/LatestNews";
import { VratKathaGrid } from "./_components/VratKatha";
import { LatestVideos } from "./_components/Videos";
import { Newsletter } from "./_components/Newsletter";
import { Band, Container, SectionHeading } from "./_components/SectionHeading";
import { LINKS } from "./_components/links";
import {
  GridSkeleton,
  HeroSkeleton,
  RailSkeleton,
  Skeleton,
  TickerSkeleton,
  VideosSkeleton,
} from "./_components/Skeletons";

export default function Home() {
  return (
    <>
      <main id="main" className="flex-1">
        <section aria-label="मुख्य समाचार" className="bg-bz-cream pb-10 pt-8 lg:pb-14 lg:pt-[55px]">
          <Container className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_309px] lg:gap-8">
            <div className="flex min-w-0 flex-col gap-5">
              <Suspense fallback={<TickerSkeleton />}>
                <Ticker />
              </Suspense>
              <Suspense fallback={<HeroSkeleton />}>
                <HeroPosts />
              </Suspense>
            </div>
            <aside aria-label="पंचांग और व्रत कथाएँ" className="grid min-w-0 gap-5 md:grid-cols-2 md:items-start lg:flex lg:flex-col lg:items-stretch">
              <Suspense fallback={<Skeleton className="h-[270px]" />}>
                <PanchangCard />
              </Suspense>
              <Suspense fallback={<Skeleton className="h-36" />}>
                <UpcomingVrat />
              </Suspense>
            </aside>
          </Container>
        </section>

        <Band aria-labelledby="stories-title" className="bg-white">
          <SectionHeading id="stories-title" title="वेब स्टोरी" href={LINKS.stories} />
          <div className="mt-10">
            <Suspense fallback={<RailSkeleton />}>
              <WebStoriesRail />
            </Suspense>
          </div>
        </Band>

        <Band aria-labelledby="jaane-title" className="bg-bz-cream">
          <SectionHeading id="jaane-title" title="जानें" />
          <Suspense fallback={<Skeleton className="mt-6 h-[500px]" />}>
            <Jaane />
          </Suspense>
        </Band>

        <Band aria-labelledby="news-title" className="bg-white">
          <SectionHeading id="news-title" title="लेटेस्ट न्यूज" href={LINKS.news} />
          <div className="mt-10">
            <Suspense fallback={<Skeleton className="h-[455px]" />}>
              <LatestNews />
            </Suspense>
          </div>
        </Band>

        <Band aria-labelledby="vrat-title" className="bg-bz-cream">
          <SectionHeading id="vrat-title" title="व्रत कथा" href={LINKS.vratKatha} />
          <div className="mt-10">
            <Suspense fallback={<GridSkeleton count={6} height="h-40" />}>
              <VratKathaGrid />
            </Suspense>
          </div>
        </Band>

        <Suspense fallback={<VideosSkeleton />}>
          <LatestVideos />
        </Suspense>

        <Newsletter />
      </main>
    </>
  );
}
