import type { Metadata } from "next";
import { pageMetadata, wpLink } from "@/lib/seo";
import { ARTICLE_COPY } from "@/lib/article-copy";
import { localHref, type Lang } from "@/lib/english-path";
import { STORIES_PAGE_COPY } from "@/lib/page-copy";
import { hindiLang } from "@/lib/text-lang";
import { JsonLd } from "../../_components/JsonLd";
import { pageJsonLd } from "@/lib/json-ld";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getWebStoriesPage } from "@/lib/wordpress";
import { safeResult } from "@/lib/safe";
import { EMPTY_COPY, HUB } from "@/lib/state-copy";
import { PagePills } from "../../_components/Pagination";
import { PER_PAGE } from "@/lib/pagination";
import { Container } from "../../_components/SectionHeading";
import { Newsletter } from "../../_components/Newsletter";
import { WebStoriesPageSkeleton } from "../../_components/PageSkeleton";
import { StateEmpty, StateError } from "../../_components/StateViews";
import { getLang } from "@/lib/lang";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await getLang(), "/web-stories/", { hi: STORIES_PAGE_COPY.hi.meta, en: STORIES_PAGE_COPY.en.meta });
}

const gridCls =
  "grid grid-cols-[repeat(auto-fill,minmax(min(150px,100%),1fr))] gap-3 md:grid-cols-[repeat(auto-fill,minmax(200px,1fr))] md:gap-5";

async function StoriesGrid({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const lang = await getLang();
  const sp = await searchParams;
  const raw = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  const page = Math.max(1, Math.min(500, Number.parseInt(raw ?? "1", 10) || 1));
  const res = await safeResult(getWebStoriesPage(page, PER_PAGE.webStories));
  if (!res.ok) return <StateError lang={lang} />;
  const result = res.data;
  if (result.stories.length === 0) {
    if (page > 1) notFound();
    return <StateEmpty lang={lang} message={EMPTY_COPY[lang].stories} hub={HUB[lang].home} />;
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
                <span lang={hindiLang(s.title, lang)} className="line-clamp-2 min-h-[2.8em] text-[15px] font-semibold leading-[1.4] text-hz-ink group-hover:text-hz-link">
                  {s.title}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <PagePills lang={lang} basePath="/web-stories/" current={page} total={result.totalPages} />
    </>
  );
}

function WebStoriesPageContent({
  searchParams,
  lang,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  lang: Lang;
}) {
  const copy = STORIES_PAGE_COPY[lang];
  const words = ARTICLE_COPY[lang];
  return (
    <main id="main" className="flex-1 bg-hz-page font-hz-text text-hz-ink">
      <section className="border-b border-hz-rule bg-hz-band">
        <Container className="flex flex-col gap-2.5 py-6 md:py-10">
          <nav aria-label={words.breadcrumb} className="flex flex-wrap gap-2 text-sm text-hz-caption">
            <Link href={localHref("/", lang)} className="text-hz-caption">
              {words.home}
            </Link>
            <span aria-hidden>/</span>
            <span>{copy.name}</span>
          </nav>
          <h1 className="m-0 font-hz-display text-[32px] font-normal leading-[1.2] text-bz-brown md:text-[44px]">{copy.heading}</h1>
          <p className="m-0 max-w-[680px] text-[17px] leading-[1.65] text-hz-body">
            {copy.tagline}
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
export default async function WebStoriesPage(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const lang = await getLang();
  return (
    <Suspense fallback={<WebStoriesPageSkeleton lang={lang} />}>
      <WebStoriesPageContent {...props} lang={lang} />
      <JsonLd wpUrl={wpLink("/web-stories/")} english={pageJsonLd({ type: "CollectionPage", path: "/web-stories/", name: STORIES_PAGE_COPY.en.name, description: STORIES_PAGE_COPY.en.meta.description })} />
    </Suspense>
  );
}
