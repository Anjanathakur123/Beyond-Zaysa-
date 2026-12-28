import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CATEGORY_COPY } from "@/lib/category-copy";
import { CHILD_ORDER, categoryName } from "@/lib/category-names";
import { ARTICLE_COPY } from "@/lib/article-copy";
import { cardsFor } from "@/lib/english-cards";
import { CATEGORY_PAGE_COPY, LIST_COPY } from "@/lib/page-copy";
import { CATEGORY_ROUTES } from "@/lib/routes";
import type { CategoryRoute } from "@/lib/routes";
import { safeResult } from "@/lib/safe";
import { EMPTY_COPY } from "@/lib/state-copy";
import { getPostsPage, stripTags } from "@/lib/wordpress";
import { ArticleCard } from "./ArticleCard";
import { IntroCard } from "./IntroCard";
import { PagePills } from "./Pagination";
import { ScrollFade } from "./ScrollFade";
import { PER_PAGE } from "@/lib/pagination";
import { Container } from "./SectionHeading";
import { Newsletter } from "./Newsletter";
import { StateEmpty, StateError } from "./StateViews";
import { CategoryListingSkeleton } from "./Skeletons";
import { getLang } from "@/lib/lang";
import { localHref, type Lang } from "@/lib/english-path";


const tabBase = "flex min-h-11 shrink-0 items-center border-b-[3px] px-0.5 py-3 text-[17px] motion-safe:transition-colors motion-safe:duration-150 motion-safe:ease-out-strong";

function Tabs({ route, count, lang }: { route: CategoryRoute; count: number | null; lang: Lang }) {
  const pillar = CATEGORY_ROUTES[route.parent!];
  const pillarTitle = CATEGORY_COPY[lang][pillar.slug].title;
  const siblings = (CHILD_ORDER[pillar.path] ?? pillar.children).map((p) => CATEGORY_ROUTES[p]);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hz-rule">
      <ScrollFade tone="page" className="min-w-0 max-w-full">
      <nav aria-label={CATEGORY_PAGE_COPY[lang].topics(pillarTitle)} className="bz-hide-scrollbar flex max-w-full gap-5 overflow-x-auto pr-8">
        {siblings.map((s) => {
          const active = s.path === route.path;
          return (
            <Link
              key={s.path}
              href={localHref(`/${s.path}/`, lang)}
              aria-current={active ? "page" : undefined}
              className={`${tabBase} ${active ? "border-bz-saffron font-bold text-bz-brown" : "border-transparent font-semibold text-hz-caption hover:text-bz-brown"}`}
            >
              {categoryName(s.slug, lang, s.name, "title")}
            </Link>
          );
        })}
      </nav>
      </ScrollFade>
      {count !== null && <span className="pb-2 text-sm text-hz-caption">{LIST_COPY[lang].articleCount(count)}</span>}
    </div>
  );
}

async function Listing({
  route,
  searchParams,
}: {
  route: CategoryRoute;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const lang = await getLang();
  const pillar = CATEGORY_ROUTES[route.parent!];
  const sp = await searchParams;
  const raw = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  const page = Math.max(1, Number.parseInt(raw ?? "1", 10) || 1);
  const res = await safeResult(getPostsPage([route.id], page, PER_PAGE.category));
  // WordPress returns out-of-range pages empty: a 404 past page 1. A failed fetch is NOT a 404; it shows the error state.
  if (page > 1 && res.ok && res.data.posts.length === 0) notFound();
  if (!res.ok) {
    return (
      <>
        <Tabs route={route} count={null} lang={lang} />
        <StateError lang={lang} />
      </>
    );
  }
  const result = res.data;
  const posts = await cardsFor(result.posts, lang);
  return (
    <>
      <Tabs route={route} count={result.total > 0 ? result.total : null} lang={lang} />
      {result.posts.length === 0 ? (
        <StateEmpty lang={lang}
          message={EMPTY_COPY[lang].category}
          hub={{ href: `/${pillar.path}/`, label: CATEGORY_PAGE_COPY[lang].backTo(CATEGORY_COPY[lang][pillar.slug].title) }}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((p, i) => (
              <ArticleCard key={p.id} post={p} lang={lang} priority={i < 3} excerpt showCategory={false} />
            ))}
          </div>
          <PagePills lang={lang} basePath={`/${route.path}/`} current={page} total={result.totalPages} />
        </>
      )}
    </>
  );
}

export function CategoryListing({
  route,
  searchParams,
  lang,
}: {
  route: CategoryRoute;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  lang: Lang;
}) {
  const copy = CATEGORY_COPY[lang][route.slug];
  const pillar = CATEGORY_ROUTES[route.parent!];
  const name = categoryName(route.slug, lang, copy.title, "title");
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
            <Link href={localHref(`/${pillar.path}/`, lang)} className="text-hz-caption">
              {CATEGORY_COPY[lang][pillar.slug].title}
            </Link>
            <span aria-hidden>/</span>
            <span>{name}</span>
          </nav>
          <h1 className="font-hz-display text-[32px] font-normal leading-[1.2] text-bz-brown md:text-[44px]">{name}</h1>
          <p className="max-w-[720px] text-[17px] leading-[1.7] text-hz-body">{stripTags(copy.desc)}</p>
        </Container>
      </section>
      <Container className="flex flex-col gap-7 pb-10 pt-4 md:pb-16 md:pt-8">
        <Suspense fallback={<CategoryListingSkeleton lang={lang} />}>
          <Listing route={route} searchParams={searchParams} />
        </Suspense>
      </Container>
      <IntroCard intro={copy.intro} more={copy.more} lang={lang} />
      <Newsletter />
    </main>
  );
}
