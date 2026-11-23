import { Suspense } from "react";
import { CATEGORY_IDS } from "@/lib/wordpress";
import { PageHero } from "./PageHero";
import { BreadcrumbBar } from "./Breadcrumb";
import { PostsGrid, PostsGridSkeleton } from "./PostsGrid";
import { Sidebar } from "./Sidebar";
import { Container } from "./SectionHeading";

/** Date of the live "News" WP page, shown in its hero (the CMS page's own publish date). */
const NEWS_PAGE_DATE = "2025-07-11T06:44:00";

export function NewsArchive({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <main id="main" className="flex-1 bg-white">
      <PageHero image="/images/news-hero.svg" imageClassName="object-center" label="News" title="न्यूज़" date={NEWS_PAGE_DATE} />
      <Container className="grid grid-cols-[minmax(0,1fr)] gap-[30px] py-8 lg:grid-cols-[minmax(0,1fr)_29.3%] lg:py-10">
        <div className="flex min-w-0 flex-col gap-4">
          <BreadcrumbBar items={[{ label: "Home", href: "/" }, { label: "न्यूज़" }]} />
          <div>
            <p className="text-base font-semibold leading-normal text-bz-saffron">न्यूज़</p>
            <h2 className="pb-5 font-heading text-2xl font-semibold leading-normal text-bz-brown md:text-[30px]">
              लेटेस्ट न्यूज़
            </h2>
            <Suspense fallback={<PostsGridSkeleton />}>
              <PostsGrid
                categoryIds={[CATEGORY_IDS.news]}
                perPage={6}
                basePath="/news"
                searchParams={searchParams}
                readMore="और पढ़ें"
              />
            </Suspense>
          </div>
        </div>
        <Sidebar variant="news" />
      </Container>
    </main>
  );
}
