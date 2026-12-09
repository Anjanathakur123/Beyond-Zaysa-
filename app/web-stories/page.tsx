import type { Metadata } from "next";
import { seoMetadata, wpLink } from "@/lib/seo";
import { JsonLd } from "../_components/JsonLd";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getWebStoriesPage } from "@/lib/wordpress";
import { safeResult } from "@/lib/safe";
import { EMPTY_COPY, HUB } from "@/lib/state-copy";
import { PagePills } from "../_components/Pagination";
import { PER_PAGE } from "@/lib/pagination";
import { Container } from "../_components/SectionHeading";
import { Newsletter } from "../_components/Newsletter";
import { WebStoriesPageSkeleton } from "../_components/PageSkeleton";
import { StateEmpty, StateError } from "../_components/StateViews";

export async function generateMetadata(): Promise<Metadata> {
  return seoMetadata("/web-stories/", {
    title: "Discover Trending Web Stories | Indian Temples, Festivals & Hindu Mythology - BeyondZasya",
    description:
      "Discover Web Stories: Dive into Hindu mythology, temples across India, major festivals, gods & goddesses legends, and cultural heritage in engaging visual format.",
  });
}


const gridCls =
  "grid grid-cols-[repeat(auto-fill,minmax(min(150px,100%),1fr))] gap-3 md:grid-cols-[repeat(auto-fill,minmax(200px,1fr))] md:gap-5";

async function StoriesGrid({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  const page = Math.max(1, Math.min(500, Number.parseInt(raw ?? "1", 10) || 1));
  const res = await safeResult(getWebStoriesPage(page, PER_PAGE.webStories));
  if (!res.ok) return <StateError />;
  const result = res.data;
  if (result.stories.length === 0) {
    if (page > 1) notFound();
    return <StateEmpty message={EMPTY_COPY.stories} hub={HUB.home} />;
  }
  return (
    <>
      <ul className={gridCls}>
        {result.stories.map((s) => (
          <li key={s.id}>
            {/* Web stories are AMP pages that live on WordPress, so this is a plain (same-tab) link. */}
            <a
              href={s.link}
              className="group flex h-full flex-col overflow-hidden rounded-2xl border border-hz-rule bg-white active:scale-[0.97] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong"
            >
              <div className="relative aspect-[9/16] shrink-0 overflow-hidden bg-hz-band">
                {s.poster && (
                  <Image
                    src={s.poster.url}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 240px, 50vw"
                    className="object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out-strong group-hover:scale-[1.03]"
                  />
                )}
              </div>
              {/* Caption sits in its own area below the poster so the poster's baked-in text never collides with it. */}
              <span className="block px-3 py-2.5">
                <span className="line-clamp-2 min-h-[2.8em] text-[15px] font-semibold leading-[1.4] text-hz-ink group-hover:text-hz-link">
                  {s.title}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <PagePills basePath="/web-stories/" current={page} total={result.totalPages} />
    </>
  );
}

function WebStoriesPageContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <main id="main" className="flex-1 bg-hz-page font-hz-text text-hz-ink">
      <section className="border-b border-hz-rule bg-hz-band">
        <Container className="flex flex-col gap-2.5 py-6 md:py-10">
          <nav aria-label="ब्रेडक्रम्ब" className="flex flex-wrap gap-2 text-sm text-hz-caption">
            <Link href="/" className="text-hz-caption">
              होम
            </Link>
            <span aria-hidden>/</span>
            <span>वेब स्टोरी</span>
          </nav>
          <h1 className="m-0 font-hz-display text-[32px] font-normal leading-[1.2] text-bz-brown md:text-[44px]">वेब स्टोरीज़</h1>
          <p className="m-0 max-w-[680px] text-[17px] leading-[1.65] text-hz-body">
            मंदिर, त्योहार और माइथोलॉजी, एक मिनट की तस्वीरों वाली कहानियों में। टैप करें और आगे बढ़ते जाएँ।
          </p>
        </Container>
      </section>
      <Container className="flex flex-col gap-8 pb-10 pt-6 md:pb-16 md:pt-10">
        <StoriesGrid searchParams={searchParams} />
      </Container>
      <Newsletter />
    </main>
  );
}

/** Reads searchParams, so the whole page sits behind one Suspense boundary: the stories skeleton shows until the header and grid are both ready, then they appear together. */
export default function WebStoriesPage(props: Parameters<typeof WebStoriesPageContent>[0]) {
  return (
    <Suspense fallback={<WebStoriesPageSkeleton />}>
      <WebStoriesPageContent {...props} />
      <JsonLd wpUrl={wpLink("/web-stories/")} />
    </Suspense>
  );
}
