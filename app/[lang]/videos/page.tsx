import type { Metadata } from "next";
import { pageMetadata, wpLink } from "@/lib/seo";
import type { Lang } from "@/lib/english-path";
import { VIDEOS_PAGE_COPY } from "@/lib/page-copy";
import { JsonLd } from "../../_components/JsonLd";
import { pageJsonLd } from "@/lib/json-ld";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getAllVideos } from "@/lib/youtube";
import { safeResult } from "@/lib/safe";
import { EMPTY_COPY, HUB } from "@/lib/state-copy";
import { Container } from "../../_components/SectionHeading";
import { VideoBrowser } from "../../_components/VideoBrowser";
import { VideosHeader } from "../../_components/VideosHeader";
import { Newsletter } from "../../_components/Newsletter";
import { VideosPageSkeleton } from "../../_components/PageSkeleton";
import { StateEmpty, StateError } from "../../_components/StateViews";
import { getLang } from "@/lib/lang";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await getLang(), "/videos/", { hi: { ...VIDEOS_PAGE_COPY.hi.meta, ownDescription: true }, en: VIDEOS_PAGE_COPY.en.meta });
}

const PER_PAGE = 6;

const headerCls = "border-b border-hz-rule bg-hz-band text-hz-ink";
const headerContainerCls = "flex flex-col gap-6 pb-8 pt-6 md:pb-12 md:pt-10";
const gridContainerCls = "flex flex-col gap-8 pb-10 pt-8 md:pb-16 md:pt-12";

/** The static header band plus a body (state view or skeleton), for every state before the real VideoBrowser arrives. */
function VideosShell({ children, lang }: { children: React.ReactNode; lang: Lang }) {
  return (
    <>
      <section className={headerCls}>
        <Container className={headerContainerCls}>
          <VideosHeader lang={lang} />
        </Container>
      </section>
      <Container className={gridContainerCls}>{children}</Container>
    </>
  );
}

async function VideosContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const lang = await getLang();
  const sp = await searchParams;
  const raw = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  const page = Math.max(1, Math.min(500, Number.parseInt(raw ?? "1", 10) || 1));
  const res = await safeResult(getAllVideos());
  // null: every video source failed (getAllVideos caches that briefly instead of throwing).
  if (!res.ok || res.data === null) {
    return (
      <VideosShell lang={lang}>
        <StateError lang={lang} />
      </VideosShell>
    );
  }
  const videos = res.data;
  if (videos.length === 0) {
    return (
      <VideosShell lang={lang}>
        <StateEmpty lang={lang} message={EMPTY_COPY[lang].videos} hub={HUB[lang].home} />
      </VideosShell>
    );
  }
  if (page > Math.max(1, Math.ceil((videos.length - 1) / PER_PAGE))) notFound();
  return <VideoBrowser lang={lang} videos={videos} page={page} perPage={PER_PAGE} />;
}

function VideosPageContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <main id="main" className="flex-1 bg-hz-page font-hz-text text-hz-ink">
      <VideosContent searchParams={searchParams} />
      <Newsletter />
    </main>
  );
}

/** Reads searchParams, so the whole page sits behind one Suspense boundary: the videos skeleton shows until the header and grid are both ready, then they appear together. */
export default async function VideosPage(props: Parameters<typeof VideosPageContent>[0]) {
  const lang = await getLang();
  return (
    <Suspense fallback={<VideosPageSkeleton lang={lang} />}>
      <VideosPageContent {...props} />
      <JsonLd wpUrl={wpLink("/videos/")} english={pageJsonLd({ type: "CollectionPage", path: "/videos/", name: VIDEOS_PAGE_COPY.en.name, description: VIDEOS_PAGE_COPY.en.meta.description })} />
    </Suspense>
  );
}
