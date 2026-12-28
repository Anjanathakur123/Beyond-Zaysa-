import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { searchContent } from "@/lib/wordpress";
import { ARTICLE_COPY } from "@/lib/article-copy";
import { localHref } from "@/lib/english-path";
import { cardsFor } from "@/lib/english-cards";
import { LIST_COPY, SEARCH_COPY } from "@/lib/page-copy";
import { safeResult } from "@/lib/safe";
import { EMPTY_COPY, HUB } from "@/lib/state-copy";
import { StateEmpty, StateError } from "../../_components/StateViews";
import { Container } from "../../_components/SectionHeading";
import { ArticleCard } from "../../_components/ArticleCard";
import { MORE_BUTTON } from "../../_components/button-styles";
import { Newsletter } from "../../_components/Newsletter";
import { SearchPageSkeleton } from "../../_components/PageSkeleton";
import { getLang } from "@/lib/lang";

export async function generateMetadata(): Promise<Metadata> {
  return { title: SEARCH_COPY[await getLang()].meta.title, robots: { index: false, follow: true } };
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const PER_PAGE = 12;
const MAX_PAGE = 8; // WordPress caps per_page at 100.
const GRID = "grid grid-cols-[repeat(auto-fit,minmax(min(320px,100%),1fr))] gap-x-8 gap-y-10";

function first(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

async function SearchPageContent({ searchParams }: { searchParams: SearchParams }) {
  const lang = await getLang();
  const sp = await searchParams;
  const query = first(sp.q).trim().slice(0, 100);
  const page = Math.max(1, Math.min(MAX_PAGE, Number.parseInt(first(sp.page) || "1", 10) || 1));
  const res = query ? await safeResult(searchContent(query, PER_PAGE * page)) : null;
  const data = res?.ok ? res.data : undefined;
  const posts = await cardsFor(data?.posts ?? [], lang);
  const total = data?.total ?? 0;
  const copy = SEARCH_COPY[lang];
  const words = ARTICLE_COPY[lang];
  const hasMore = page < MAX_PAGE && posts.length < total;

  return (
    <main id="main" className="flex-1 bg-hz-page font-hz-text text-hz-ink">
      <section className="border-b border-hz-rule bg-hz-band">
        <Container className="flex flex-col gap-4 py-6 md:py-10">
          <nav aria-label={words.breadcrumb} className="flex flex-wrap gap-2 text-sm text-hz-caption">
            <Link href={localHref("/", lang)} className="text-hz-caption">
              {words.home}
            </Link>
            <span aria-hidden>/</span>
            <span>{copy.name}</span>
          </nav>
          <h1 className="m-0 font-hz-display text-[32px] font-normal leading-[1.2] text-bz-brown md:text-[44px]">
            {query ? copy.results(query) : copy.name}
          </h1>
          <form role="search" action={localHref("/search", lang)} method="get" className="flex max-w-[560px] gap-2">
            <label htmlFor="page-search" className="sr-only">
              {copy.name}
            </label>
            <input
              id="page-search"
              type="search"
              name="q"
              defaultValue={query}
              autoComplete="off"
              placeholder={copy.placeholder}
              className="h-12 min-w-0 flex-1 rounded-xl border border-[#c9b691] bg-white px-4 text-base text-hz-ink outline-none placeholder:text-hz-caption focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bz-brown"
            />
            <button
              type="submit"
              className="h-12 shrink-0 rounded-xl bg-bz-brown px-6 text-base font-bold text-hz-page active:scale-[0.97] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong"
            >
              {copy.name}
            </button>
          </form>
          {res?.ok && total > 0 && <p className="m-0 text-[15px] text-hz-caption">{copy.found(total)}</p>}
        </Container>
      </section>
      <Container className="flex flex-col gap-8 pb-10 pt-7 md:pb-[72px] md:pt-12">
        {!query ? (
          <p className="py-10 text-center text-[17px] text-hz-body">{copy.prompt}</p>
        ) : !res?.ok ? (
          <StateError lang={lang} />
        ) : posts.length === 0 ? (
          <StateEmpty lang={lang} message={EMPTY_COPY[lang].search(query)} hub={HUB[lang].explore} />
        ) : (
          <>
            <div className={GRID}>
              {posts.map((post, i) => (
                <ArticleCard key={post.id} post={post} lang={lang} priority={i < 3} />
              ))}
            </div>
            {hasMore && (
              <div className="flex justify-center">
                <Link
                  href={localHref(`/search?q=${encodeURIComponent(query)}&page=${page + 1}`, lang)}
                  scroll={false}
                  className={MORE_BUTTON}
                >
                  {LIST_COPY[lang].moreResults}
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
export default async function SearchPage(props: { searchParams: SearchParams }) {
  const lang = await getLang();
  return (
    <Suspense fallback={<SearchPageSkeleton lang={lang} />}>
      <SearchPageContent {...props} />
    </Suspense>
  );
}
