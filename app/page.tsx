import { Newsletter } from "./_components/Newsletter";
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
import { Suspense } from "react";
import type { Metadata } from "next";
import { liveTitle } from "@/lib/wordpress";
import { PageSkeleton } from "./_components/PageSkeleton";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: { absolute: await liveTitle("/", "Beyond Zasya | माइथोलॉजी, हेरिटेज और कल्चर") },
    alternates: { canonical: "/" },
  };
}

/** Home page, v2 card layout. Every section loads before the page shows (see the default export). */
function HomeContent() {
  return (
    <main id="main" className="flex-1 bg-hz-page font-hz-text text-hz-ink">
      <TrendingStrip />

      <LeadStories />

      <PanchangBand />

      <CategoryTiles />

      <HomeWebStories />

      <EditorsPicks />

      <Pillars />

      <HomeNews />

      <MostReadAndVideo />

      <Newsletter />
    </main>
  );
}

/** The whole page appears at once: one Suspense boundary shows the full-page skeleton until every section is ready. */
export default function Home() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <HomeContent />
    </Suspense>
  );
}
