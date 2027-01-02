import type { Metadata } from "next";
import { pageMetadata, wpLink } from "@/lib/seo";
import { ARTICLE_COPY } from "@/lib/article-copy";
import { categoryName } from "@/lib/category-names";
import { localHref, type Lang } from "@/lib/english-path";
import { cardsFor } from "@/lib/english-cards";
import { EXPLORE_COPY, LIST_COPY } from "@/lib/page-copy";
import { JsonLd } from "../../_components/JsonLd";
import { pageJsonLd } from "@/lib/json-ld";
import { Suspense } from "react";
import Link from "next/link";
import { CATEGORY_IDS, getPostsPage } from "@/lib/wordpress";
import type { Post } from "@/lib/wordpress";
import { getMostReadPosts } from "@/lib/popular";
import { safeResult } from "@/lib/safe";
import { EMPTY_COPY, HUB } from "@/lib/state-copy";
import { Container } from "../../_components/SectionHeading";
import { Newsletter } from "../../_components/Newsletter";
import { ScrollFade } from "../../_components/ScrollFade";
import { ArticleCard } from "../../_components/ArticleCard";
import { MORE_BUTTON } from "../../_components/button-styles";
import { ExplorePageSkeleton } from "../../_components/PageSkeleton";
import { StateEmpty, StateError } from "../../_components/StateViews";
import { getLang } from "@/lib/lang";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await getLang(), "/explore/", { hi: { ...EXPLORE_COPY.hi.meta, ownDescription: true }, en: EXPLORE_COPY.en.meta });
}

const PER_PAGE = 9;
const MAX_PAGE = 11; // WordPress caps per_page at 100, so 9 * 11 = 99.
/** How many posts the "popular" sort lists (top Google Analytics posts). */
const POPULAR_COUNT = 24;

type Sort = "new" | "popular";
type Cat = "all" | "mythology" | "heritage" | "culture" | "news";
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const SORTS: Sort[] = ["new", "popular"];
const CATS: Cat[] = ["all", "mythology", "heritage", "culture", "news"];

const catLabel = (cat: Cat, lang: Lang) => (cat === "all" ? EXPLORE_COPY[lang].all : categoryName(cat, lang, cat));

/** Category slugs (WordPress) that belong to each filter group, used to filter the curated popular list. */
const GROUP_SLUGS: Record<Exclude<Cat, "all">, string[]> = {
  mythology: ["mythology", "temples", "stories", "gods"],
  heritage: ["heritage", "sacred-sites", "legends", "books"],
  culture: ["culture", "festivals", "symbols", "rituals"],
  news: ["news"],
};

function categoryIds(cat: Cat): number[] {
  if (cat === "all") {
    return [...CATEGORY_IDS.mythology, ...CATEGORY_IDS.heritage, ...CATEGORY_IDS.culture, CATEGORY_IDS.news];
  }
  return cat === "news" ? [CATEGORY_IDS.news] : [...CATEGORY_IDS[cat]];
}

function first(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

/** Build an /explore href, dropping default values so the default URL stays clean. */
function href(lang: Lang, sort: Sort, cat: Cat, page = 1) {
  const q = new URLSearchParams();
  if (sort !== "new") q.set("sort", sort);
  if (cat !== "all") q.set("cat", cat);
  if (page > 1) q.set("page", String(page));
  const s = q.toString();
  return localHref(s ? `/explore/?${s}` : "/explore/", lang);
}

function Controls({ sort, cat, lang }: { sort: Sort; cat: Cat; lang: Lang }) {
  const copy = EXPLORE_COPY[lang];
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hz-rule">
      <nav aria-label={copy.sortLabel} className="flex gap-2">
        {SORTS.map((s, i) => {
          const active = s === sort;
          return (
            <Link
              key={s}
              href={href(lang, s, cat)}
              scroll={false}
              aria-current={active ? "page" : undefined}
              className={`border-b-[3px] px-1 py-3 text-[17px] no-underline motion-safe:transition-colors motion-safe:duration-200 ${i === 0 ? "mr-4" : ""} ${
                active ? "border-bz-saffron font-bold text-bz-brown" : "border-transparent font-semibold text-hz-caption hover:text-bz-brown"
              }`}
            >
              {copy.sorts[s]}
            </Link>
          );
        })}
      </nav>
      <ScrollFade tone="page" className="min-w-0 max-w-full">
      <nav aria-label={copy.categoryLabel} className="bz-hide-scrollbar flex max-w-full gap-2 overflow-x-auto pb-2.5 pr-8">
        {CATS.map((c) => {
          const active = c === cat;
          return (
            <Link
              key={c}
              href={href(lang, sort, c)}
              scroll={false}
              aria-current={active ? "page" : undefined}
              className={`flex h-11 shrink-0 items-center rounded-full px-4 text-[15px] font-semibold no-underline motion-safe:transition-[background-color,color,scale] motion-safe:duration-200 motion-safe:ease-out-strong active:scale-[0.97] ${
                active ? "bg-bz-brown text-hz-page" : "border border-[#C9B691] text-hz-ink hover:bg-hz-band"
              }`}
            >
              {catLabel(c, lang)}
            </Link>
          );
        })}
      </nav>
      </ScrollFade>
    </div>
  );
}

const SECTION = "flex flex-col gap-7 pb-10 pt-6 md:pb-16 md:pt-10";

async function ExploreResults({ searchParams }: { searchParams: SearchParams }) {
  const lang = await getLang();
  const sp = await searchParams;
  const sortRaw = first(sp.sort);
  const catRaw = first(sp.cat);
  const sort: Sort = sortRaw === "popular" ? "popular" : "new";
  const cat: Cat = CATS.find((c) => c === catRaw) ?? "all";
  const page = Math.max(1, Math.min(MAX_PAGE, Number.parseInt(first(sp.page) ?? "1", 10) || 1));

  let posts: Post[];
  let total: number;
  if (sort === "popular") {
    const popular = await getMostReadPosts(POPULAR_COUNT);
    const inGroup = cat === "all" ? popular : popular.filter((p) => p.category && GROUP_SLUGS[cat].includes(p.category.slug));
    posts = await cardsFor(inGroup, lang);
    total = posts.length;
  } else {
    const res = await safeResult(getPostsPage(categoryIds(cat), 1, PER_PAGE * page));
    if (!res.ok) {
      return (
        <Container className={SECTION}>
          <Controls sort={sort} cat={cat} lang={lang} />
          <StateError lang={lang} />
        </Container>
      );
    }
    posts = await cardsFor(res.data.posts, lang);
    total = res.data.total;
  }

  const hasMore = sort === "new" && page < MAX_PAGE && posts.length < total;

  return (
    <Container className={SECTION}>
      <Controls sort={sort} cat={cat} lang={lang} />
      {posts.length === 0 ? (
        <StateEmpty lang={lang} message={EMPTY_COPY[lang].explore} hub={cat !== "all" || sort !== "new" ? HUB[lang].explore : HUB[lang].home} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post, i) => (
              <ArticleCard key={post.id} post={post} lang={lang} priority={i < 3} excerpt />
            ))}
          </div>
          <div className="flex flex-col items-center gap-2.5 pt-2">
            <span className="text-[14px] text-hz-caption">
              {sort === "popular" ? LIST_COPY[lang].articleCount(total) : EXPLORE_COPY[lang].shown(posts.length, total)}
            </span>
            {hasMore && (
              <Link
                href={href(lang, sort, cat, page + 1)}
                scroll={false}
                className={MORE_BUTTON}
              >
                {LIST_COPY[lang].moreArticles}
              </Link>
            )}
          </div>
        </>
      )}
    </Container>
  );
}

function ExplorePageContent({ searchParams, lang }: { searchParams: SearchParams; lang: Lang }) {
  const copy = EXPLORE_COPY[lang];
  const words = ARTICLE_COPY[lang];
  return (
    <main id="main" className="flex-1 bg-hz-page font-hz-text text-hz-ink">
      <section className="border-b border-hz-rule bg-hz-band">
        <Container className="flex flex-col gap-2.5 py-6 md:py-10">
          <nav aria-label={words.breadcrumb} className="flex flex-wrap gap-2 text-[14px] text-hz-caption">
            <Link href={localHref("/", lang)} className="hover:text-hz-link">
              {words.home}
            </Link>
            <span aria-hidden>/</span>
            <span>{copy.name}</span>
          </nav>
          <h1 className="m-0 font-hz-display text-[32px] font-normal leading-[1.2] text-bz-brown md:text-[44px]">{copy.name}</h1>
          <p className="m-0 max-w-[680px] text-[17px] leading-[1.65] text-hz-body">{copy.tagline}</p>
        </Container>
      </section>
      <ExploreResults searchParams={searchParams} />
      <Newsletter />
    </main>
  );
}

/** Reads searchParams, so the whole page sits behind one Suspense boundary: the explore skeleton shows until the header, controls and grid are all ready, then they appear together. */
export default async function ExplorePage(props: { searchParams: SearchParams }) {
  const lang = await getLang();
  return (
    <Suspense fallback={<ExplorePageSkeleton lang={lang} />}>
      <ExplorePageContent {...props} lang={lang} />
      <JsonLd wpUrl={wpLink("/explore/")} english={pageJsonLd({ type: "CollectionPage", path: "/explore/", name: EXPLORE_COPY.en.name, description: EXPLORE_COPY.en.meta.description })} />
    </Suspense>
  );
}
