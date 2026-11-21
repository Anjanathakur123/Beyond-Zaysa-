import type { Metadata } from "next";
import { Suspense } from "react";
import { Container, SectionHeading } from "../_components/SectionHeading";
import { LINKS } from "../_components/links";
import { ExplorePostGrid } from "../_components/ExploreCards";
import { ExploreGridSkeleton } from "../_components/Skeletons";
import { getLatestPosts, getPostsBySlugs } from "@/lib/wordpress";

export const metadata: Metadata = {
  title: "Explore - BeyondZasya",
  description: "लेटेस्ट पोस्ट्स",
};

/**
 * "Most popular" posts, by slug, in display order. WordPress REST exposes no view counts and the
 * live widget's query is not visible, so this list mirrors what the live page showed. Edit it to change the section.
 */
const POPULAR_SLUGS = ["ugc-supreme-court", "bollywoods-new-epic-kalki-2898-ad", "shikari-devi-temple"];

export default function ExplorePage() {
  return (
    <main id="main" className="flex-1 bg-bz-cream pb-8 pt-8">
      <Container className="flex flex-col gap-8">
        <section aria-labelledby="latest-title">
          <SectionHeading id="latest-title" title="लेटेस्ट पोस्ट्स" href={LINKS.latestPosts} size="lg" />
          <div className="mt-4">
            <Suspense fallback={<ExploreGridSkeleton />}>
              <ExplorePostGrid fetcher={() => getLatestPosts(3)} />
            </Suspense>
          </div>
        </section>
        <section aria-labelledby="popular-title">
          <SectionHeading id="popular-title" title="मोस्ट पॉपुलर" href={LINKS.mostPopular} size="lg" />
          <div className="mt-4">
            <Suspense fallback={<ExploreGridSkeleton />}>
              <ExplorePostGrid fetcher={() => getPostsBySlugs(POPULAR_SLUGS)} />
            </Suspense>
          </div>
        </section>
      </Container>
    </main>
  );
}
