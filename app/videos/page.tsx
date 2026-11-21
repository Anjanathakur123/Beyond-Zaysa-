import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getLatestVideos } from "@/lib/youtube";
import { safe } from "@/lib/safe";
import { Container } from "../_components/SectionHeading";
import { Sidebar } from "../_components/Sidebar";
import { Skeleton } from "../_components/Skeletons";
import { VideoBrowser } from "../_components/VideoBrowser";
import { VideoPlayer } from "../_components/VideoPlayer";

export const metadata: Metadata = {
  title: "Videos - BeyondZasya",
  description: "सभी वीडियो - BeyondZasya YouTube चैनल के नवीनतम वीडियो।",
  alternates: { canonical: "/videos" },
};

const PER_PAGE = 6;
/** The channel RSS feed only ever lists the latest 15 uploads. */
const FEED_LIMIT = 15;

async function FeaturedVideo() {
  const videos = await safe(getLatestVideos(1), []);
  const latest = videos[0];
  if (!latest) return null;
  return (
    <section aria-label="Latest video" className="relative h-[219px] w-full bg-black md:h-[415px]">
      <VideoPlayer id={latest.id} title={latest.title} variant="hero" priority />
    </section>
  );
}

async function VideoList({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  const page = Math.max(1, Math.min(500, Number.parseInt(raw ?? "1", 10) || 1));
  const videos = await safe(getLatestVideos(FEED_LIMIT), []);
  if (videos.length === 0) return <p className="py-8 text-bz-muted">अभी वीडियो लोड नहीं हो सके। कृपया थोड़ी देर बाद फिर कोशिश करें।</p>;
  if (page > Math.ceil(videos.length / PER_PAGE)) notFound();
  return <VideoBrowser videos={videos} page={page} perPage={PER_PAGE} />;
}

export default function VideosPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <main id="main" className="flex-1 bg-white">
      <Suspense fallback={<Skeleton className="h-[219px] w-full rounded-none md:h-[415px]" />}>
        <FeaturedVideo />
      </Suspense>
      <Container className="grid grid-cols-[minmax(0,1fr)] gap-[30px] py-8 lg:grid-cols-[minmax(0,1fr)_29.3%] lg:py-10">
        <Suspense
          fallback={
            <div className="flex flex-col gap-4" aria-hidden>
              <Skeleton className="h-10 w-40" />
              <Skeleton className="h-12 max-w-[399px] rounded-[27px]" />
              <div className="grid gap-[30px] sm:grid-cols-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="aspect-[3/2] rounded-xl" />
                ))}
              </div>
            </div>
          }
        >
          <VideoList searchParams={searchParams} />
        </Suspense>
        <Sidebar variant="videos" />
      </Container>
    </main>
  );
}
