import { Newsletter } from "../_components/Newsletter";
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
} from "../_components/home/HomeSections";
import { Suspense } from "react";
import type { Metadata } from "next";
import { homeJsonLd } from "@/lib/json-ld";
import { pageMetadata, wpLink } from "@/lib/seo";
import { SITE_COPY } from "@/lib/site-copy";
import type { Lang } from "@/lib/english-path";
import { JsonLd } from "../_components/JsonLd";
import { PageSkeleton } from "../_components/PageSkeleton";
import { getLang } from "@/lib/lang";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  const head = (code: Lang) => ({ title: { absolute: SITE_COPY[code].meta.title }, description: SITE_COPY[code].meta.description });
  return pageMetadata(lang, "/", { hi: head("hi"), en: head("en") });
}

/** Home page, v2 card layout. Every section loads before the page shows (see the default export). */
function HomeContent({ lang }: { lang: Lang }) {
  return (
    <main id="main" className="flex-1 bg-hz-page font-hz-text text-hz-ink">
      <TrendingStrip lang={lang} />

      <LeadStories lang={lang} />

      <PanchangBand lang={lang} />

      <CategoryTiles lang={lang} />

      <HomeWebStories lang={lang} />

      <EditorsPicks lang={lang} />

      <Pillars lang={lang} />

      <HomeNews lang={lang} />

      <MostReadAndVideo lang={lang} />

      <Newsletter />
    </main>
  );
}

/** The whole page appears at once: one Suspense boundary shows the full-page skeleton until every section is ready. */
export default async function Home() {
  const lang = await getLang();
  return (
    <Suspense fallback={<PageSkeleton lang={lang} />}>
      <HomeContent lang={lang} />
      <JsonLd wpUrl={wpLink("/")} english={homeJsonLd()} />
    </Suspense>
  );
}
