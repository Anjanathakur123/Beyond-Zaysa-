import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLatestPosts, getPostsPage, CATEGORY_IDS } from "@/lib/wordpress";
import type { Post } from "@/lib/wordpress";
import { formatDateHi } from "@/lib/format";
import { toSitePath } from "@/lib/routes";
import { safe } from "@/lib/safe";
import { Newsletter } from "./Newsletter";
import { PagePills } from "./Pagination";
import { Container } from "./SectionHeading";
import { Skeleton } from "./Skeletons";
import { PanchangCompact } from "./home/HomeSections";

const PER_PAGE = 10;

function LeadStory({ post }: { post: Post }) {
  return (
    <a
      href={toSitePath(post.link)}
      className="group flex flex-col gap-3.5 pb-7 active:scale-[0.99] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong"
    >
      {post.image ? (
        <div className="relative aspect-video overflow-hidden rounded-xl bg-hz-rule">
          <Image
            src={post.image.src}
            alt={post.title || ""}
            fill
            priority
            sizes="(min-width:1024px) 720px, 100vw"
            className="object-cover"
          />
        </div>
      ) : (
        <div aria-hidden className="aspect-video rounded-xl bg-hz-rule" />
      )}
      <time dateTime={post.date} className="text-sm text-hz-caption">
        {formatDateHi(post.date)}
      </time>
      <h2 className="m-0 text-balance font-hz-display text-[26px] font-normal leading-[1.3] text-hz-ink motion-safe:transition-colors motion-safe:duration-150 group-hover:text-hz-link md:text-[34px]">
        {post.title}
      </h2>
      {post.excerpt && <p className="m-0 line-clamp-3 text-[17px] leading-[1.65] text-hz-body">{post.excerpt}</p>}
    </a>
  );
}

function NewsRows({ posts }: { posts: Post[] }) {
  return (
    <ul className="m-0 list-none p-0">
      {posts.map((p, i) => (
        <li key={p.id}>
          <a
            href={toSitePath(p.link)}
            className={`group flex items-start gap-4 border-t border-hz-rule py-5 active:scale-[0.99] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong ${i === posts.length - 1 ? "border-b" : ""}`}
          >
            <div className="relative aspect-[4/3] w-[104px] shrink-0 overflow-hidden rounded-xl bg-hz-rule md:w-[200px]">
              {p.image ? (
                <Image
                  src={p.image.src}
                  alt=""
                  fill
                  sizes="(min-width:768px) 200px, 104px"
                  className="object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out-strong group-hover:scale-[1.03]"
                />
              ) : (
                <span aria-hidden className="absolute inset-0" />
              )}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <time dateTime={p.date} className="text-sm text-hz-caption">
                {formatDateHi(p.date)}
              </time>
              <h3 className="m-0 line-clamp-3 font-hz-text text-[17px] font-semibold leading-[1.4] text-hz-ink motion-safe:transition-colors motion-safe:duration-150 group-hover:text-hz-link md:text-xl">
                {p.title}
              </h3>
              {p.excerpt && (
                <p className="m-0 line-clamp-2 hidden text-[15px] leading-[1.6] text-hz-body sm:block">{p.excerpt}</p>
              )}
            </div>
          </a>
        </li>
      ))}
    </ul>
  );
}

function NewsSkeleton() {
  return (
    <div aria-hidden className="flex flex-col">
      <div className="flex flex-col gap-3.5 pb-7">
        <Skeleton className="aspect-video rounded-xl bg-hz-band" />
        <Skeleton className="h-4 w-1/4 bg-hz-band" />
        <Skeleton className="h-8 w-full bg-hz-band" />
        <Skeleton className="h-8 w-3/4 bg-hz-band" />
      </div>
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="flex gap-4 border-t border-hz-rule py-5">
          <Skeleton className="aspect-[4/3] w-[104px] shrink-0 rounded-xl bg-hz-band md:w-[200px]" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-1/4 bg-hz-band" />
            <Skeleton className="h-5 w-full bg-hz-band" />
            <Skeleton className="h-5 w-2/3 bg-hz-band" />
          </div>
        </div>
      ))}
    </div>
  );
}

async function NewsList({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  const page = Math.max(1, Math.min(500, Number.parseInt(raw ?? "1", 10) || 1));
  const result = await safe(getPostsPage([CATEGORY_IDS.news], page, PER_PAGE), null);
  if (!result) return <p className="py-8 text-hz-body">अभी खबरें लोड नहीं हो सकीं। कृपया थोड़ी देर बाद फिर कोशिश करें।</p>;
  if (result.posts.length === 0) {
    if (page > 1) notFound();
    return <p className="py-8 text-hz-body">अभी कोई खबर उपलब्ध नहीं।</p>;
  }
  const lead = page === 1 ? result.posts[0] : undefined;
  const rest = page === 1 ? result.posts.slice(1) : result.posts;
  return (
    <>
      {lead && <LeadStory post={lead} />}
      <NewsRows posts={rest} />
      <div className="mt-5">
        <PagePills basePath="/news" current={page} total={result.totalPages} />
      </div>
    </>
  );
}

async function LatestPosts() {
  const posts = await safe(getLatestPosts(4), []);
  if (posts.length === 0) return null;
  return (
    <section aria-labelledby="news-latest-title" className="flex flex-col">
      <h2 id="news-latest-title" className="m-0 border-b-2 border-bz-brown pb-2 font-hz-text text-xl font-bold text-bz-brown">
        लेटेस्ट पोस्ट
      </h2>
      <ul className="m-0 list-none p-0">
        {posts.map((p, i) => (
          <li key={p.id}>
            <a
              href={toSitePath(p.link)}
              className={`group flex flex-col gap-0.5 py-3 ${i > 0 ? "border-t border-hz-rule" : ""}`}
            >
              <span className="text-[17px] font-semibold leading-[1.45] text-hz-ink motion-safe:transition-colors motion-safe:duration-150 group-hover:text-hz-link">
                {p.title}
              </span>
              <time dateTime={p.date} className="text-sm text-hz-caption">
                {formatDateHi(p.date)}
              </time>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function LatestSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-3">
      <Skeleton className="h-7 w-1/2 bg-hz-band" />
      {Array.from({ length: 4 }).map((_, i) => (
        <Skeleton key={i} className="h-12 bg-hz-band" />
      ))}
    </div>
  );
}

export function NewsArchive({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <main id="main" className="flex-1 bg-hz-page font-hz-text text-hz-ink">
      <section className="border-b border-hz-rule bg-hz-band">
        <Container className="flex flex-col gap-2.5 py-6 md:py-10">
          <nav aria-label="ब्रेडक्रम्ब" className="flex flex-wrap gap-2 text-sm text-hz-caption">
            <Link href="/" className="text-hz-caption">
              होम
            </Link>
            <span aria-hidden>/</span>
            <span>न्यूज़</span>
          </nav>
          <h1 className="m-0 font-hz-display text-[32px] font-normal leading-[1.2] text-bz-brown md:text-[44px]">लेटेस्ट न्यूज़</h1>
          <p className="m-0 max-w-[680px] text-[17px] leading-[1.65] text-hz-body">
            त्योहार, व्रत, मुहूर्त और धर्म से जुड़ी आज की ताज़ा खबरें।
          </p>
        </Container>
      </section>
      <Container className="flex flex-wrap gap-12 pb-10 pt-6 md:pb-[72px] md:pt-12">
        <div className="flex min-w-0 flex-[3_1_560px] flex-col">
          <Suspense fallback={<NewsSkeleton />}>
            <NewsList searchParams={searchParams} />
          </Suspense>
        </div>
        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-3.5">
          <Suspense fallback={<div aria-hidden className="mb-[18px] h-[300px] rounded-[20px] border border-hz-rule bg-hz-band" />}>
            <PanchangCompact aside />
          </Suspense>
          <Suspense fallback={<LatestSkeleton />}>
            <LatestPosts />
          </Suspense>
        </aside>
      </Container>
      <Newsletter />
    </main>
  );
}
