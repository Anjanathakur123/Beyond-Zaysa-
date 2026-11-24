import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CATEGORY_COPY } from "@/lib/category-copy";
import { CHILD_ORDER, SUB_NAME } from "@/lib/category-names";
import { CATEGORY_ROUTES } from "@/lib/routes";
import type { CategoryRoute } from "@/lib/routes";
import { safe } from "@/lib/safe";
import { getPostsPage, stripTags } from "@/lib/wordpress";
import { ArticleCard } from "./ArticleCard";
import { IntroCard } from "./IntroCard";
import { pageList } from "./Pagination";
import { Container } from "./SectionHeading";
import { Skeleton } from "./Skeletons";

const PER_PAGE = 9;

const pill =
  "flex items-center justify-center rounded-xl text-base active:scale-[0.97] motion-safe:transition-[scale,background-color,color] motion-safe:duration-150 motion-safe:ease-out-strong";
const pillLink = `${pill} border border-[#C9B691] font-semibold text-hz-ink hover:bg-hz-band`;

function PagePills({ route, current, total }: { route: CategoryRoute; current: number; total: number }) {
  if (total <= 1) return null;
  const href = (n: number) => (n <= 1 ? `/${route.path}` : `/${route.path}?page=${n}`);
  return (
    <nav aria-label="पेज" className="flex flex-wrap items-center justify-center gap-2 pt-2">
      {current > 1 && (
        <Link href={href(current - 1)} rel="prev" className={`${pillLink} h-11 px-[18px]`}>
          पिछला
        </Link>
      )}
      {pageList(current, total).map((p, i) =>
        p === "gap" ? (
          <span key={`gap-${i}`} aria-hidden className="flex size-11 items-center justify-center text-base text-hz-caption">
            …
          </span>
        ) : p === current ? (
          <span key={p} aria-current="page" className={`${pill} size-11 bg-bz-brown font-bold text-hz-page`}>
            {p}
          </span>
        ) : (
          <Link key={p} href={href(p)} aria-label={`पेज ${p}`} className={`${pillLink} size-11`}>
            {p}
          </Link>
        ),
      )}
      {current < total && (
        <Link href={href(current + 1)} rel="next" className={`${pillLink} h-11 px-[18px]`}>
          अगला
        </Link>
      )}
    </nav>
  );
}

const tabBase = "flex min-h-11 shrink-0 items-center border-b-[3px] px-0.5 py-3 text-[17px] motion-safe:transition-colors motion-safe:duration-150 motion-safe:ease-out-strong";

function Tabs({ route, count }: { route: CategoryRoute; count: number | null }) {
  const pillar = CATEGORY_ROUTES[route.parent!];
  const pillarTitle = CATEGORY_COPY[pillar.slug].title;
  const siblings = (CHILD_ORDER[pillar.path] ?? pillar.children).map((p) => CATEGORY_ROUTES[p]);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hz-rule">
      <nav aria-label={`${pillarTitle} के विषय`} className="bz-hide-scrollbar flex max-w-full gap-5 overflow-x-auto">
        {siblings.map((s) => {
          const active = s.path === route.path;
          return (
            <Link
              key={s.path}
              href={`/${s.path}`}
              aria-current={active ? "page" : undefined}
              className={`${tabBase} ${active ? "border-bz-saffron font-bold text-bz-brown" : "border-transparent font-semibold text-hz-caption hover:text-bz-brown"}`}
            >
              {SUB_NAME[s.slug] ?? s.name}
            </Link>
          );
        })}
      </nav>
      {count !== null && <span className="pb-2 text-sm text-hz-caption">{count} लेख</span>}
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
  const sp = await searchParams;
  const raw = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  const page = Math.max(1, Number.parseInt(raw ?? "1", 10) || 1);
  const result = await safe(getPostsPage([route.id], page, PER_PAGE), null);
  // WordPress rejects out-of-range pages (400 → null) or returns them empty: both are a 404 past page 1.
  if (page > 1 && (!result || result.posts.length === 0)) notFound();
  return (
    <>
      <Tabs route={route} count={result && result.total > 0 ? result.total : null} />
      {!result ? (
        <p className="text-hz-body">लेख अभी लोड नहीं हो सके। कृपया थोड़ी देर बाद फिर कोशिश करें।</p>
      ) : result.posts.length === 0 ? (
        <p className="text-hz-body">इस श्रेणी में अभी कोई लेख नहीं।</p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {result.posts.map((p, i) => (
              <ArticleCard key={p.id} post={p} priority={i < 3} excerpt showCategory={false} />
            ))}
          </div>
          <PagePills route={route} current={page} total={result.totalPages} />
        </>
      )}
    </>
  );
}

function ListingSkeleton({ route }: { route: CategoryRoute }) {
  return (
    <>
      <Tabs route={route} count={null} />
      <div aria-hidden className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex flex-col gap-2.5 rounded-2xl border border-hz-rule bg-white px-3 pb-5 pt-3">
            <Skeleton className="aspect-video w-full rounded-xl" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ))}
      </div>
    </>
  );
}

export function CategoryListing({
  route,
  searchParams,
}: {
  route: CategoryRoute;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const copy = CATEGORY_COPY[route.slug];
  const pillar = CATEGORY_ROUTES[route.parent!];
  const name = SUB_NAME[route.slug] ?? copy.title;
  return (
    <main id="main" className="flex-1 bg-hz-page font-hz-text text-hz-ink">
      <section className="border-b border-hz-rule bg-hz-band">
        <Container className="flex flex-col gap-2.5 py-6 md:py-10">
          <nav aria-label="ब्रेडक्रम्ब" className="flex flex-wrap gap-2 text-sm text-hz-caption">
            <Link href="/" className="text-hz-caption">
              होम
            </Link>
            <span aria-hidden>/</span>
            <Link href={`/${pillar.path}`} className="text-hz-caption">
              {CATEGORY_COPY[pillar.slug].title}
            </Link>
            <span aria-hidden>/</span>
            <span>{name}</span>
          </nav>
          <h1 className="font-hz-display text-[32px] font-normal leading-[1.2] text-bz-brown md:text-[44px]">{name}</h1>
          <p className="max-w-[720px] text-[17px] leading-[1.7] text-hz-body">{stripTags(copy.desc)}</p>
        </Container>
      </section>
      <Container className="flex flex-col gap-7 pb-10 pt-4 md:pb-16 md:pt-8">
        <Suspense fallback={<ListingSkeleton route={route} />}>
          <Listing route={route} searchParams={searchParams} />
        </Suspense>
      </Container>
      <IntroCard intro={copy.intro} more={copy.more} />
    </main>
  );
}
