import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { searchContent } from "@/lib/wordpress";
import { safeResult } from "@/lib/safe";
import { EMPTY_COPY, HUB } from "@/lib/state-copy";
import { StateEmpty, StateError } from "../_components/StateViews";
import { Container } from "../_components/SectionHeading";
import { ArticleCard } from "../_components/ArticleCard";
import { MORE_BUTTON } from "../_components/button-styles";
import { Newsletter } from "../_components/Newsletter";
import { SearchPageSkeleton } from "../_components/PageSkeleton";

export const metadata: Metadata = {
  title: "खोजें - BeyondZasya",
  robots: { index: false, follow: true },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const PER_PAGE = 12;
const MAX_PAGE = 8; // WordPress caps per_page at 100.
const GRID = "grid grid-cols-[repeat(auto-fit,minmax(min(320px,100%),1fr))] gap-x-8 gap-y-10";

function first(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

async function SearchPageContent({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const query = first(sp.q).trim().slice(0, 100);
  const page = Math.max(1, Math.min(MAX_PAGE, Number.parseInt(first(sp.page) || "1", 10) || 1));
  const res = query ? await safeResult(searchContent(query, PER_PAGE * page)) : null;
  const data = res?.ok ? res.data : undefined;
  const posts = data?.posts ?? [];
  const total = data?.total ?? 0;
  const hasMore = page < MAX_PAGE && posts.length < total;

  return (
    <main id="main" className="flex-1 bg-hz-page font-hz-text text-hz-ink">
      <section className="border-b border-hz-rule bg-hz-band">
        <Container className="flex flex-col gap-4 py-6 md:py-10">
          <nav aria-label="ब्रेडक्रम्ब" className="flex flex-wrap gap-2 text-sm text-hz-caption">
            <Link href="/" className="text-hz-caption">
              होम
            </Link>
            <span aria-hidden>/</span>
            <span>खोजें</span>
          </nav>
          <h1 className="m-0 font-hz-display text-[32px] font-normal leading-[1.2] text-bz-brown md:text-[44px]">
            {query ? <>“{query}” के नतीजे</> : "खोजें"}
          </h1>
          <form role="search" action="/search" method="get" className="flex max-w-[560px] gap-2">
            <label htmlFor="page-search" className="sr-only">
              खोजें
            </label>
            <input
              id="page-search"
              type="search"
              name="q"
              defaultValue={query}
              autoComplete="off"
              placeholder="मंदिर, कथा, त्योहार खोजें"
              className="h-12 min-w-0 flex-1 rounded-xl border border-[#c9b691] bg-white px-4 text-base text-hz-ink outline-none placeholder:text-hz-caption focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bz-brown"
            />
            <button
              type="submit"
              className="h-12 shrink-0 rounded-xl bg-bz-brown px-6 text-base font-bold text-hz-page active:scale-[0.97] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong"
            >
              खोजें
            </button>
          </form>
          {res?.ok && total > 0 && <p className="m-0 text-[15px] text-hz-caption">{total} नतीजे मिले</p>}
        </Container>
      </section>
      <Container className="flex flex-col gap-8 pb-10 pt-7 md:pb-[72px] md:pt-12">
        {!query ? (
          <p className="py-10 text-center text-[17px] text-hz-body">मंदिर, व्रत कथा, त्योहार या देवी-देवता का नाम लिखकर खोजें।</p>
        ) : !res?.ok ? (
          <StateError />
        ) : posts.length === 0 ? (
          <StateEmpty message={`“${query}” ${EMPTY_COPY.search}`} hub={HUB.explore} />
        ) : (
          <>
            <div className={GRID}>
              {posts.map((post, i) => (
                <ArticleCard key={post.id} post={post} priority={i < 3} />
              ))}
            </div>
            {hasMore && (
              <div className="flex justify-center">
                <Link
                  href={`/search?q=${encodeURIComponent(query)}&page=${page + 1}`}
                  scroll={false}
                  className={MORE_BUTTON}
                >
                  और नतीजे देखें
                </Link>
              </div>
            )}
          </>
        )}
      </Container>
      <Newsletter />
    </main>
  );
}

/** Reads searchParams, so the whole page sits behind one Suspense boundary showing the search-shaped skeleton. */
export default function SearchPage(props: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<SearchPageSkeleton />}>
      <SearchPageContent {...props} />
    </Suspense>
  );
}
