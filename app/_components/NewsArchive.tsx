import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getLatestPosts, getPostsPage, CATEGORY_IDS } from "@/lib/wordpress";
import type { Post } from "@/lib/wordpress";
import { formatDate } from "@/lib/format";
import { siteHref } from "@/lib/routes";
import { ARTICLE_COPY } from "@/lib/article-copy";
import { cardsFor } from "@/lib/english-cards";
import { NEWS_PAGE_COPY } from "@/lib/page-copy";
import { hindiLang } from "@/lib/text-lang";
import { safe, safeResult } from "@/lib/safe";
import { EMPTY_COPY, HUB } from "@/lib/state-copy";
import { Newsletter } from "./Newsletter";
import { PagePills } from "./Pagination";
import { PER_PAGE } from "@/lib/pagination";
import { Container } from "./SectionHeading";
import { PanchangCompact } from "./home/HomeSections";
import { StateEmpty, StateError } from "./StateViews";
import { NewsListSkeleton } from "./Skeletons";
import { getLang } from "@/lib/lang";
import { localHref, type Lang } from "@/lib/english-path";


function LeadStory({ post, lang }: { post: Post; lang: Lang }) {
  return (
    <a
      href={siteHref(post.link, lang)}
      className="group flex flex-col gap-3.5 pb-7 active:scale-[0.99] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong"
    >
      {post.image ? (
        <div className="relative aspect-video overflow-hidden rounded-xl bg-hz-rule">
          <Image
            src={post.image.src}
            alt={post.title || ""}
            lang={hindiLang(post.title, lang)}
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
        {formatDate(post.date, lang)}
      </time>
      <h2 lang={hindiLang(post.title, lang)} className="m-0 text-balance font-hz-display text-[26px] font-normal leading-[1.3] text-hz-ink motion-safe:transition-colors motion-safe:duration-150 group-hover:text-hz-link md:text-[34px]">
        {post.title}
      </h2>
      {post.excerpt && <p lang={hindiLang(post.excerpt, lang)} className="m-0 line-clamp-3 text-[17px] leading-[1.65] text-hz-body">{post.excerpt}</p>}
    </a>
  );
}

function NewsRows({ posts, lang }: { posts: Post[]; lang: Lang }) {
  return (
    <ul className="m-0 list-none p-0">
      {posts.map((p, i) => (
        <li key={p.id}>
          <a
            href={siteHref(p.link, lang)}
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
                {formatDate(p.date, lang)}
              </time>
              <h3 lang={hindiLang(p.title, lang)} className="m-0 line-clamp-3 font-hz-text text-[17px] font-semibold leading-[1.4] text-hz-ink motion-safe:transition-colors motion-safe:duration-150 group-hover:text-hz-link md:text-xl">
                {p.title}
              </h3>
              {p.excerpt && (
                <p lang={hindiLang(p.excerpt, lang)} className="m-0 line-clamp-2 hidden text-[15px] leading-[1.6] text-hz-body sm:block">{p.excerpt}</p>
              )}
            </div>
          </a>
        </li>
      ))}
    </ul>
  );
}

async function NewsList({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const lang = await getLang();
  const sp = await searchParams;
  const raw = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  const page = Math.max(1, Math.min(500, Number.parseInt(raw ?? "1", 10) || 1));
  const res = await safeResult(getPostsPage([CATEGORY_IDS.news], page, PER_PAGE.news));
  if (!res.ok) return <StateError lang={lang} />;
  const result = res.data;
  if (result.posts.length === 0) {
    if (page > 1) notFound();
    return <StateEmpty lang={lang} message={EMPTY_COPY[lang].news} hub={HUB[lang].home} />;
  }
  const posts = await cardsFor(result.posts, lang);
  const lead = page === 1 ? posts[0] : undefined;
  const rest = page === 1 ? posts.slice(1) : posts;
  return (
    <>
      {lead && <LeadStory post={lead} lang={lang} />}
      <NewsRows posts={rest} lang={lang} />
      <div className="mt-5">
        <PagePills lang={lang} basePath="/news/" current={page} total={result.totalPages} />
      </div>
    </>
  );
}

async function LatestPosts({ lang }: { lang: Lang }) {
  const posts = await cardsFor(await safe(getLatestPosts(4), []), lang);
  if (posts.length === 0) return null;
  return (
    <section aria-labelledby="news-latest-title" className="flex flex-col">
      <h2 id="news-latest-title" className="m-0 border-b-2 border-bz-brown pb-2 font-hz-text text-xl font-bold text-bz-brown">
        {NEWS_PAGE_COPY[lang].latestPosts}
      </h2>
      <ul className="m-0 list-none p-0">
        {posts.map((p, i) => (
          <li key={p.id}>
            <a
              href={siteHref(p.link, lang)}
              className={`group flex flex-col gap-0.5 py-3 ${i > 0 ? "border-t border-hz-rule" : ""}`}
            >
              <span lang={hindiLang(p.title, lang)} className="text-[17px] font-semibold leading-[1.45] text-hz-ink motion-safe:transition-colors motion-safe:duration-150 group-hover:text-hz-link">
                {p.title}
              </span>
              <time dateTime={p.date} className="text-sm text-hz-caption">
                {formatDate(p.date, lang)}
              </time>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function NewsArchive({
  searchParams,
  lang,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  lang: Lang;
}) {
  const copy = NEWS_PAGE_COPY[lang];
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
            <span>{copy.name}</span>
          </nav>
          <h1 className="m-0 font-hz-display text-[32px] font-normal leading-[1.2] text-bz-brown md:text-[44px]">{copy.heading}</h1>
          <p className="m-0 max-w-[680px] text-[17px] leading-[1.65] text-hz-body">
            {copy.tagline}
          </p>
        </Container>
      </section>
      <Container className="flex flex-wrap gap-12 pb-10 pt-6 md:pb-[72px] md:pt-12">
        <div className="flex min-w-0 flex-[3_1_560px] flex-col">
          <Suspense fallback={<NewsListSkeleton lang={lang} />}>
            <NewsList searchParams={searchParams} />
          </Suspense>
        </div>
        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-3.5">
            <PanchangCompact lang={lang} aside />
          <LatestPosts lang={lang} />
        </aside>
      </Container>
      <Newsletter />
    </main>
  );
}
