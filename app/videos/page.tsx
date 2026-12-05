import type { Metadata } from "next";
import { seoMetadata, wpLink } from "@/lib/seo";
import { JsonLd } from "../_components/JsonLd";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getAllVideos } from "@/lib/youtube";
import { safe } from "@/lib/safe";
import { Container } from "../_components/SectionHeading";
import { VideoBrowser } from "../_components/VideoBrowser";
import { VideosHeader } from "../_components/VideosHeader";
import { Newsletter } from "../_components/Newsletter";
import { PageSkeleton } from "../_components/PageSkeleton";

export async function generateMetadata(): Promise<Metadata> {
  return seoMetadata("/videos/", {
    title: "Videos - BeyondZasya",
    description: "सभी वीडियो - BeyondZasya YouTube चैनल के नवीनतम वीडियो।",
  });
}

const PER_PAGE = 6;

const headerCls = "bg-[#3A2414] text-hz-cream-text";
const headerContainerCls = "flex flex-col gap-6 pb-8 pt-6 md:pb-12 md:pt-10";
const gridContainerCls = "flex flex-col gap-8 pb-10 pt-8 md:pb-16 md:pt-12";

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

function VideosPageContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <main id="main" className="flex-1 bg-hz-page font-hz-text text-hz-ink">
        <VideosContent searchParams={searchParams} />
      <Newsletter />
    </main>
  );
}

/** Reads searchParams, so the whole page sits behind one Suspense boundary showing the full-page skeleton. */
export default function VideosPage(props: Parameters<typeof VideosPageContent>[0]) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <VideosPageContent {...props} />
      <JsonLd wpUrl={wpLink("/videos/")} />
    </Suspense>
  );
}
