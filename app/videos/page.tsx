import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getAllVideos } from "@/lib/youtube";
import { safe } from "@/lib/safe";
import { Container } from "../_components/SectionHeading";
import { Skeleton } from "../_components/Skeletons";
import { VideoBrowser } from "../_components/VideoBrowser";
import { VideosHeader } from "../_components/VideosHeader";
import { Newsletter } from "../_components/Newsletter";

export const metadata: Metadata = {
  title: "Videos - BeyondZasya",
  description: "सभी वीडियो - BeyondZasya YouTube चैनल के नवीनतम वीडियो।",
  alternates: { canonical: "/videos" },
};

const PER_PAGE = 6;

const headerCls = "bg-[#3A2414] text-hz-cream-text";
const headerContainerCls = "flex flex-col gap-6 pb-8 pt-6 md:pb-12 md:pt-10";
const gridContainerCls = "flex flex-col gap-8 pb-10 pt-8 md:pb-16 md:pt-12";

function VideosSkeleton() {
  return (
    <>
      <section className={headerCls}>
        <Container className={headerContainerCls}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <VideosHeader />
            <Skeleton className="h-12 max-w-[360px] flex-[1_1_260px] rounded-xl bg-white/10" />
          </div>
          <div className="flex flex-wrap items-center gap-8" aria-hidden>
            <Skeleton className="aspect-video min-w-0 flex-[3_1_440px] rounded-xl bg-white/10" />
            <div className="flex min-w-0 flex-[2_1_300px] flex-col gap-3">
              <Skeleton className="h-4 w-24 bg-white/10" />
              <Skeleton className="h-8 w-full bg-white/10" />
              <Skeleton className="h-8 w-2/3 bg-white/10" />
              <Skeleton className="h-5 w-32 bg-white/10" />
            </div>
          </div>
        </Container>
      </section>
      <Container className={gridContainerCls}>
        <div
          className="grid grid-cols-[repeat(auto-fill,minmax(min(320px,100%),1fr))] gap-x-8 gap-y-9"
          aria-hidden
        >
          {Array.from({ length: PER_PAGE }).map((_, i) => (
            <div key={i} className="flex flex-col gap-2.5">
              <Skeleton className="aspect-video rounded-xl bg-hz-band" />
              <Skeleton className="h-6 w-4/5 bg-hz-band" />
            </div>
          ))}
        </div>
      </Container>
    </>
  );
}

async function VideosContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  const page = Math.max(1, Math.min(500, Number.parseInt(raw ?? "1", 10) || 1));
  const videos = await safe(getAllVideos(), []);
  if (videos.length === 0) {
    return (
      <>
        <section className={headerCls}>
          <Container className={headerContainerCls}>
            <VideosHeader />
          </Container>
        </section>
        <Container className={gridContainerCls}>
          <p className="py-8 text-hz-body">अभी वीडियो लोड नहीं हो सके। कृपया थोड़ी देर बाद फिर कोशिश करें।</p>
        </Container>
      </>
    );
  }
  if (page > Math.max(1, Math.ceil((videos.length - 1) / PER_PAGE))) notFound();
  return <VideoBrowser videos={videos} page={page} perPage={PER_PAGE} />;
}

export default function VideosPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <main id="main" className="flex-1 bg-hz-page font-hz-text text-hz-ink">
      <Suspense fallback={<VideosSkeleton />}>
        <VideosContent searchParams={searchParams} />
      </Suspense>
      <Newsletter />
    </main>
  );
}
