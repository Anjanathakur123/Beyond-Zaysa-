import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AUTHOR_DETAILS, authorPath, initials } from "@/lib/authors";
import { safe, safeResult } from "@/lib/safe";
import { EMPTY_COPY, HUB } from "@/lib/state-copy";
import { getAuthorBySlug, getAuthorPostsPage, getAuthors } from "@/lib/wordpress";
import { englishUrl, pageMetadata, wpLink } from "@/lib/seo";
import { cardsFor } from "@/lib/english-cards";
import { AUTHOR_PAGE_COPY, LIST_COPY } from "@/lib/page-copy";
import type { WpAuthorProfile } from "@/lib/wordpress";
import { JsonLd } from "../../../_components/JsonLd";
import { pageJsonLd } from "@/lib/json-ld";
import { Container } from "../../../_components/SectionHeading";
import { ArticleCard } from "../../../_components/ArticleCard";
import { MORE_BUTTON } from "../../../_components/button-styles";
import { Newsletter } from "../../../_components/Newsletter";
import { StateEmpty, StateError } from "../../../_components/StateViews";
import { ArticleGridSkeleton, Bone, SectionSkeleton } from "../../../_components/Skeletons";
import { localHref, type Lang } from "@/lib/english-path";
import { getLang } from "@/lib/lang";

/**
 * Which author (or a 404) is decided from the URL, so there's no URL-independent shell; the author lookup and its
 * notFound() run before any Suspense boundary, which keeps unknown slugs a real HTTP 404. Only the article list
 * streams (behind a card-shaped skeleton). Known authors are prerendered via generateStaticParams.
 */
export const instant = false;

type Params = Promise<{ slug: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const PER_PAGE = 9;
const MAX_PAGE = 11; // WordPress caps per_page at 100, so 9 * 11 = 99.

/**
 * With Cache Components an empty list fails the build ("empty-generate-static-params"). When WordPress can't list
 * the authors (no WORDPRESS_API_URL, a timeout), a placeholder is prerendered as a 404 instead, and the real author
 * pages render on their first visit.
 */
const NO_AUTHORS = "__no-authors__";

export async function generateStaticParams() {
  const authors = await safe(getAuthors(), []);
  return authors.length > 0 ? authors.map((a) => ({ slug: a.slug })) : [{ slug: NO_AUTHORS }];
}

async function loadAuthor(params: Params): Promise<WpAuthorProfile | null> {
  const { slug } = await params;
  if (slug === NO_AUTHORS) return null;
  // No safe() here: a WordPress failure must reach error.tsx, not read as "no such author" and answer 404.
  return getAuthorBySlug(decodeURIComponent(slug));
}

/** The bio the page's description starts from: the app's own for the author, else WordPress's. */
const authorBio = (author: WpAuthorProfile) => AUTHOR_DETAILS[author.slug]?.bio?.[0] || author.bio;

/** The English author page's JSON-LD: a profile of the person it lists. */
function authorJsonLd(author: WpAuthorProfile) {
  const path = authorPath(author.slug);
  const bio = authorBio(author);
  return pageJsonLd({
    type: "ProfilePage",
    path,
    name: author.name,
    description: bio || AUTHOR_PAGE_COPY.en.fallbackDescription(author.name),
    extra: { mainEntity: { "@type": "Person", name: author.name, url: englishUrl(path), description: bio || undefined } },
  });
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const author = await loadAuthor(params);
  if (!author) return {};
  const title = { absolute: `${author.name} - BeyondZasya` };
  const bio = authorBio(author);
  return pageMetadata(await getLang(), authorPath(author.slug), {
    hi: { title, description: bio || AUTHOR_PAGE_COPY.hi.fallbackDescription(author.name) },
    en: { title, description: bio || AUTHOR_PAGE_COPY.en.fallbackDescription(author.name) },
  });
}

function AuthorHeader({ author, lang }: { author: WpAuthorProfile; lang: Lang }) {
  const details = AUTHOR_DETAILS[author.slug] ?? {};
  const bio = details.bio ?? (author.bio ? [author.bio] : []);
  return (
    <section className="border-b border-hz-rule bg-hz-band">
      <Container className="flex flex-wrap items-start gap-x-8 gap-y-6 py-7 md:py-12">
        <span
          aria-hidden
          className="flex size-[88px] shrink-0 items-center justify-center rounded-full bg-bz-brown font-hz-display text-[32px] text-bz-saffron md:size-32 md:text-[40px]"
        >
          {initials(author.name)}
        </span>
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-2">
          <span className="text-[13px] font-bold tracking-[0.06em] text-hz-link">{AUTHOR_PAGE_COPY[lang].label}</span>
          <h1 className="m-0 font-hz-display text-[32px] font-normal leading-[1.2] text-bz-brown md:text-[44px]">{author.name}</h1>
          {bio.map((para, i) => (
            <p key={i} className="m-0 max-w-[720px] text-[17px] leading-[1.7] text-hz-ink">
              {para}
            </p>
          ))}
          {(details.company || details.linkedin) && (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[15px] text-hz-body">
              {details.company && (
                <span>
                  <span className="font-bold">Company:</span> {details.company}
                </span>
              )}
              {details.linkedin && (
                <a
                  href={details.linkedin}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex min-h-11 items-center font-bold text-hz-link hover:underline"
                >
                  LinkedIn
                </a>
              )}
            </div>
          )}
        </div>
      </Container>
    </section>
  );
}

const SECTION = "flex flex-col gap-7 pb-10 pt-7 md:pb-[72px] md:pt-12";
const GRID = "grid grid-cols-[repeat(auto-fit,minmax(min(320px,100%),1fr))] gap-x-8 gap-y-10";

function ArticlesHeading({ count, lang }: { count?: number; lang: Lang }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b-2 border-bz-brown pb-2.5">
      <h2 className="m-0 font-hz-display text-[26px] font-normal text-bz-brown md:text-[32px]">{AUTHOR_PAGE_COPY[lang].articles}</h2>
      {count !== undefined && count > 0 && <span className="text-[14px] text-hz-caption">{LIST_COPY[lang].articleCount(count)}</span>}
    </div>
  );
}

function AuthorArticlesSkeleton({ lang }: { lang: Lang }) {
  return (
    <Container className={SECTION}>
      <SectionSkeleton lang={lang} className="flex flex-col gap-7">
        <div className="flex items-baseline justify-between gap-4 border-b-2 border-hz-rule pb-2.5">
          <Bone className="h-8 w-20 md:h-9" />
          <Bone className="h-4 w-14" />
        </div>
        <ArticleGridSkeleton count={PER_PAGE} grid={GRID} />
      </SectionSkeleton>
    </Container>
  );
}

/** Cumulative "load more": ?page=N shows the first N × 9 articles. */
async function AuthorArticles({ author, searchParams }: { author: WpAuthorProfile; searchParams: SearchParams }) {
  const lang = await getLang();
  const sp = await searchParams;
  const raw = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  const page = Math.max(1, Math.min(MAX_PAGE, Number.parseInt(raw ?? "1", 10) || 1));
  const res = await safeResult(getAuthorPostsPage(author.id, 1, PER_PAGE * page));
  if (!res.ok) {
    return (
      <Container className={SECTION}>
        <ArticlesHeading lang={lang} />
        <StateError lang={lang} />
      </Container>
    );
  }
  const { total } = res.data;
  const posts = await cardsFor(res.data.posts, lang);
  const hasMore = page < MAX_PAGE && posts.length < total;

  return (
    <Container className={SECTION}>
      <ArticlesHeading count={total} lang={lang} />
      {posts.length === 0 ? (
        <StateEmpty lang={lang} message={EMPTY_COPY[lang].author} hub={HUB[lang].explore} />
      ) : (
        <>
          <div className={GRID}>
            {posts.map((post, i) => (
              <ArticleCard key={post.id} post={post} lang={lang} priority={i < 3} excerpt />
            ))}
          </div>
          {hasMore && (
            <div className="flex justify-center">
              <Link href={localHref(`${authorPath(author.slug)}?page=${page + 1}`, lang)} scroll={false} className={MORE_BUTTON}>
                {LIST_COPY[lang].moreArticles}
              </Link>
            </div>
          )}
        </>
      )}
    </Container>
  );
}

export default async function AuthorPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const lang = await getLang();
  const author = await loadAuthor(params);
  if (!author) notFound();
  return (
    <main id="main" className="flex-1 bg-hz-page font-hz-text text-hz-ink">
      <AuthorHeader author={author} lang={lang} />
      <Suspense fallback={<AuthorArticlesSkeleton lang={lang} />}>
        <AuthorArticles author={author} searchParams={searchParams} />
      </Suspense>
      <Newsletter />
      <JsonLd wpUrl={wpLink(authorPath(author.slug))} english={authorJsonLd(author)} />
    </main>
  );
}
