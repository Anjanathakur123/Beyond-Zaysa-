import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AUTHOR_DETAILS, authorPath, initials } from "@/lib/authors";
import { safe } from "@/lib/safe";
import { getAuthorBySlug, getAuthorPostsPage, getAuthors } from "@/lib/wordpress";
import type { WpAuthorProfile } from "@/lib/wordpress";
import { Container } from "../../_components/SectionHeading";
import { ListCard, ListCardSkeleton, MORE_BUTTON } from "../../_components/ListCard";
import { Newsletter } from "../../_components/Newsletter";

/**
 * Which author (or a 404) is decided from the URL, so there's no URL-independent shell; blocking keeps unknown
 * slugs a real HTTP 404. Known authors are prerendered via generateStaticParams.
 */
export const instant = false;

type Params = Promise<{ slug: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const PER_PAGE = 9;
const MAX_PAGE = 11; // WordPress caps per_page at 100, so 9 * 11 = 99.

export async function generateStaticParams() {
  const authors = await safe(getAuthors(), []);
  return authors.map((a) => ({ slug: a.slug }));
}

async function loadAuthor(params: Params): Promise<WpAuthorProfile | null> {
  const { slug } = await params;
  return safe(getAuthorBySlug(decodeURIComponent(slug)), null);
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const author = await loadAuthor(params);
  if (!author) return {};
  return {
    title: `${author.name} - BeyondZasya`,
    description: AUTHOR_DETAILS[author.slug]?.bio?.[0] || author.bio || `${author.name} के Beyond Zasya पर लिखे सभी लेख।`,
    alternates: { canonical: authorPath(author.slug) },
  };
}

function AuthorHeader({ author }: { author: WpAuthorProfile }) {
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
          <span className="text-[13px] font-bold tracking-[0.06em] text-hz-link">लेखक</span>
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

function ArticlesHeading({ count }: { count?: number }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b-2 border-bz-brown pb-2.5">
      <h2 className="m-0 font-hz-display text-[26px] font-normal text-bz-brown md:text-[32px]">लेख</h2>
      {count !== undefined && count > 0 && <span className="text-[14px] text-hz-caption">{count} लेख</span>}
    </div>
  );
}

/** Cumulative "load more": ?page=N shows the first N × 9 articles. */
async function AuthorArticles({ author, searchParams }: { author: WpAuthorProfile; searchParams: SearchParams }) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  const page = Math.max(1, Math.min(MAX_PAGE, Number.parseInt(raw ?? "1", 10) || 1));
  const result = await safe(getAuthorPostsPage(author.id, 1, PER_PAGE * page), null);
  const posts = result?.posts ?? [];
  const total = result?.total ?? 0;
  const hasMore = page < MAX_PAGE && posts.length < total;

  return (
    <Container className={SECTION}>
      <ArticlesHeading count={total} />
      {!result ? (
        <p className="py-10 text-center text-[17px] text-hz-body">अभी लेख लोड नहीं हो सके। कृपया थोड़ी देर बाद फिर कोशिश करें।</p>
      ) : posts.length === 0 ? (
        <p className="py-10 text-center text-[17px] text-hz-body">इस लेखक के अभी कोई लेख प्रकाशित नहीं हुए हैं।</p>
      ) : (
        <>
          <div className={GRID}>
            {posts.map((post, i) => (
              <ListCard key={post.id} post={post} priority={i < 3} />
            ))}
          </div>
          {hasMore && (
            <div className="flex justify-center">
              <Link href={`${authorPath(author.slug)}?page=${page + 1}`} scroll={false} className={MORE_BUTTON}>
                और लेख देखें
              </Link>
            </div>
          )}
        </>
      )}
    </Container>
  );
}

function ArticlesSkeleton() {
  return (
    <Container className={SECTION}>
      <ArticlesHeading />
      <div aria-hidden className={GRID}>
        {Array.from({ length: 6 }).map((_, i) => (
          <ListCardSkeleton key={i} />
        ))}
      </div>
    </Container>
  );
}

export default async function AuthorPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const author = await loadAuthor(params);
  if (!author) notFound();
  return (
    <main id="main" className="flex-1 bg-hz-page font-hz-text text-hz-ink">
      <AuthorHeader author={author} />
      <Suspense fallback={<ArticlesSkeleton />}>
        <AuthorArticles author={author} searchParams={searchParams} />
      </Suspense>
      <Newsletter />
    </main>
  );
}
