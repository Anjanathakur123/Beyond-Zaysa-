import { Suspense } from "react";
import Link from "next/link";
import { CATEGORY_COPY } from "@/lib/category-copy";
import { CATEGORY_ROUTES, categoryIdsFor } from "@/lib/routes";
import type { CategoryRoute } from "@/lib/routes";
import { PageHero } from "./PageHero";
import { IntroToggle } from "./IntroToggle";
import { PostsGrid, PostsGridSkeleton } from "./PostsGrid";
import { Sidebar } from "./Sidebar";
import { Container } from "./SectionHeading";
import { LatestVideos } from "./Videos";
import { VideosSkeleton } from "./Skeletons";

/** Hero pill labels the live pillar pages use (differ slightly from the category names). */
const PILLS: Record<string, string> = {
  "hindu-mythology/temples": "मंदिर",
  "hindu-mythology/stories": "कहानियां",
  "hindu-mythology/gods": "हिंदू देवी-देवता",
  "heritage/sacred-sites": "पवित्र स्थल",
  "heritage/legends": "पौराणिक महानायक",
  "heritage/books": "पुस्तकें",
  "culture/festivals": "त्योहार",
  "culture/symbols": "प्रतीक",
  "culture/rituals": "रीति-रिवाज",
};

const PILL_ORDER: Record<string, string[]> = {
  "hindu-mythology": ["hindu-mythology/temples", "hindu-mythology/stories", "hindu-mythology/gods"],
  heritage: ["heritage/sacred-sites", "heritage/legends", "heritage/books"],
  culture: ["culture/festivals", "culture/symbols", "culture/rituals"],
};

const filterPill =
  "inline-flex min-h-11 items-center rounded px-4 text-base text-bz-brown hover:bg-bz-brown/10 active:scale-[0.97] motion-safe:transition-[scale,background-color] motion-safe:duration-150 motion-safe:ease-out-strong";

export function CategoryArchive({
  route,
  searchParams,
}: {
  route: CategoryRoute;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const copy = CATEGORY_COPY[route.slug];
  const isPillar = route.parent === null;
  const pillar = isPillar ? route : CATEGORY_ROUTES[route.parent!];
  const siblings = pillar.children.map((p) => CATEGORY_ROUTES[p]);
  return (
    <main id="main" className="flex-1 bg-white">
      <PageHero
        image={route.hero}
        overlay="brown"
        title={copy.title}
        description={copy.desc}
        pills={isPillar ? PILL_ORDER[route.path].map((p) => ({ label: PILLS[p], href: `/${p}` })) : undefined}
      />
      <Container className="grid grid-cols-[minmax(0,1fr)] gap-[30px] py-8 lg:grid-cols-[minmax(0,1fr)_29.3%] lg:py-[34px]">
        <div className="flex min-w-0 flex-col gap-6">
          <section aria-labelledby="intro-title">
            <h2 id="intro-title" className="py-3 font-heading text-2xl font-semibold leading-[1.4] text-bz-brown md:text-[30px]">
              परिचय
            </h2>
            <IntroToggle intro={copy.intro} more={copy.more} />
          </section>
          <section aria-labelledby="articles-title">
            <p className="text-base font-semibold leading-normal text-bz-saffron">{copy.label}</p>
            <h2 id="articles-title" className="font-heading text-2xl font-semibold leading-normal text-black md:text-[30px]">
              संबंधित विषयों पर आधारित लेख
            </h2>
            <nav aria-label="उप-श्रेणियाँ" className="pb-[30px] pt-4">
              <ul className="flex flex-wrap items-center gap-x-1 gap-y-1">
                <li>
                  <Link href={`/${pillar.path}`} className={`${filterPill} border border-bz-brown`}>
                    सभी देखें
                  </Link>
                </li>
                {siblings.map((s) => (
                  <li key={s.path}>
                    <Link
                      href={`/${s.path}`}
                      aria-current={s.path === route.path ? "page" : undefined}
                      className={`${filterPill} font-medium ${s.path === route.path ? "underline underline-offset-4" : ""}`}
                    >
                      {s.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <Suspense fallback={<PostsGridSkeleton />}>
              <PostsGrid
                categoryIds={isPillar ? categoryIdsFor(route) : [route.id]}
                perPage={4}
                basePath={`/${route.path}`}
                searchParams={searchParams}
                readMore={isPillar ? "और पढ़ें" : "Read More"}
              />
            </Suspense>
          </section>
        </div>
        <Sidebar />
      </Container>
      <Suspense fallback={<VideosSkeleton />}>
        <LatestVideos />
      </Suspense>
    </main>
  );
}
