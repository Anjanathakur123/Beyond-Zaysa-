import { Suspense } from "react";
import { connection } from "next/server";
import Image from "next/image";
import Link from "next/link";
import { ARTICLE_COPY } from "@/lib/article-copy";
import { categoryName } from "@/lib/category-names";
import { localHref, type Lang } from "@/lib/english-path";
import { cardsFor, neighboursFor } from "@/lib/english-cards";
import { formatDate } from "@/lib/format";
import { authorPath } from "@/lib/authors";
import { tocLabel } from "@/lib/article";
import { postBody, postCover } from "@/lib/post-body";
import { dropTitleGloss, hindiOnlyTitle } from "@/lib/post-html";
import {
  CATEGORY_ROUTES,
  NEWS,
  categoryIdsFor,
  routeBySlug,
} from "@/lib/routes";
import { englishUrl, getSeoHead } from "@/lib/seo";
import { hindiLang } from "@/lib/text-lang";
import { safeResult } from "@/lib/safe";
import { getPostsPage, stripTags } from "@/lib/wordpress";
import type { FullPost } from "@/lib/wordpress";
import { ArticleBody } from "./ArticleBody";
import { MoreList } from "./MoreList";
import { MoreListSkeleton } from "./Skeletons";
import { Newsletter } from "./Newsletter";
import { PanchangCompact } from "./home/HomeSections";
import { ListenBar } from "./ListenBar";
import { VideoFacades } from "./VideoFacades";
import { AuthorBox } from "./AuthorBox";
import { ReadingLayout } from "./ReadingLayout";
import { PrevNext, ShareRow, neighbours } from "./ArticleEnd";

type Crumb = { label: string; href: string };

/** होम / pillar / category (Home / … in English), from the post's primary category. */
function crumbsFor(post: FullPost, lang: Lang): Crumb[] {
  const copy = ARTICLE_COPY[lang];
  const crumbs: Crumb[] = [{ label: copy.home, href: localHref("/", lang) }];
  if (!post.category) return crumbs;
  if (post.category.slug === NEWS.slug) return [...crumbs, { label: copy.news, href: localHref("/news/", lang) }];
  const route = routeBySlug(post.category.slug);
  if (!route) return crumbs;
  const parent = route.parent ? CATEGORY_ROUTES[route.parent] : undefined;
  if (parent) crumbs.push({ label: categoryName(parent.slug, lang, parent.name, "title"), href: localHref(`/${parent.path}/`, lang) });
  crumbs.push({ label: categoryName(route.slug, lang, route.name, "title"), href: localHref(`/${route.path}/`, lang) });
  return crumbs;
}

/** Rough Hindi/English reading time at ~200 words a minute. */
function readingMinutes(html: string): number {
  const words = stripTags(html).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

/**
 * Single blog post: cream head (breadcrumb, title, dek, meta, listen bar), cover image, article body with a
 * contents list and the panchang in a side column, share row, previous / next, author card and
 * more posts of the category.
 * `lang="en"` is the translated post of /en/<path>/ (read from the store by lib/english-store.ts): its excerpt is the dek, the labels, date,
 * panchang, neighbours and related posts are English (a post with no English yet keeps its Hindi title, marked lang="hi"), and there is no listen bar.
 */
export async function PostView({ post, lang = "hi" }: { post: FullPost; lang?: Lang }) {
  const copy = ARTICLE_COPY[lang];
  const english = lang === "en";
  // The Hindi article's dek is Rank Math's description; the English one has no such head, so it is the translated excerpt.
  const seo = english ? post.excerpt : ((await getSeoHead(post.link))?.description ?? post.excerpt);
  const dek = seo ? dropTitleGloss(seo, post.title) : seo;
  const cover = postCover(post);
  const { html, toc } = postBody(post, lang);
  const h2s = toc.filter((t) => t.level === 2);
  const tocItems = (h2s.length > 0 ? h2s : toc).map((t) => ({ id: t.id, title: tocLabel(t.text) }));
  const crumbs = crumbsFor(post, lang);
  const title = hindiOnlyTitle(post.title);

  return (
    <main id="main" lang={english ? "en" : undefined} className="flex-1 bg-hz-page font-hz-text text-hz-ink">
      {/* head: cream band with the listen bar */}
      <section className="border-b border-hz-rule bg-hz-band">
        <div className="mx-auto flex w-full max-w-[1332px] flex-col gap-3.5 px-4 pb-6 pt-5 md:pb-9 md:pt-10">
          <nav
            aria-label={copy.breadcrumb}
            className="flex flex-wrap gap-2 text-sm text-hz-caption"
          >
            {crumbs.map((c, i) => (
              <span key={c.href} className="flex gap-2">
                {i > 0 && <span aria-hidden>/</span>}
                <Link
                  href={c.href}
                  className="text-hz-caption underline underline-offset-2 hover:text-hz-link"
                >
                  {c.label}
                </Link>
              </span>
            ))}
          </nav>
          <h1 lang={hindiLang(title, lang)} className="max-w-[860px] text-balance font-hz-display text-[28px] font-normal leading-[1.25] text-hz-ink md:text-[42px]">
            {title}
          </h1>
          {dek && (
            <p lang={hindiLang(dek, lang)} className="max-w-[760px] text-[17px] leading-[1.6] text-hz-body md:text-xl">
              {dek}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 border-y border-hz-rule py-2.5">
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 text-[15px] text-hz-body">
              {post.author && (
                <Link
                  href={localHref(authorPath(post.author.slug), lang)}
                  className="py-2.5 font-bold text-hz-ink underline underline-offset-2 hover:text-hz-link"
                >
                  {post.author.name}
                </Link>
              )}
              <time dateTime={post.date}>{formatDate(post.date, lang)}</time>
              <span>{copy.readTime(readingMinutes(html))}</span>
            </div>
          </div>
          {!english && stripTags(html) && <ListenBar targetId="post-body" title={title} label="लेख सुनें" />}
        </div>
      </section>

      {/* cover */}
      {cover && (
        <div className="mx-auto w-full max-w-[1332px] px-4 pt-6 md:pt-10">
          <div className="relative aspect-video overflow-hidden rounded-xl bg-hz-band md:aspect-[16/5]">
            <Image
              src={cover}
              alt={post.image?.alt ?? ""}
              lang={hindiLang(post.image?.alt ?? "", lang)}
              fill
              priority
              sizes="(min-width:1332px) 1300px, 100vw"
              className="object-cover"
            />
          </div>
        </div>
      )}

      {/* body: contents list + reading column + panchang side column */}
      <ReadingLayout
        toc={tocItems}
        tocLabel={copy.toc}
        asideLabel={copy.aside}
        lang={lang}
        aside={
          <Suspense fallback={null}>
            <PanchangCompact lang={lang} aside />
          </Suspense>
        }
        end={
          <div className="flex flex-col gap-6">
            <VideoFacades lang={lang} />
            <ShareRow label={copy.share} copy={{ copyLink: copy.copyLink, linkCopied: copy.linkCopied }} url={english ? englishUrl(post.link) : post.link} title={title} />
            <Suspense fallback={null}>
              <PostNeighbours post={post} lang={lang} />
            </Suspense>
            {post.author && <AuthorBox author={post.author} lang={lang} />}
          </div>
        }
      >
        <div id="post-body">
          <ArticleBody html={html} className="hz-prose" />
        </div>
      </ReadingLayout>

      <Suspense fallback={<MoreListSkeleton lang={lang} wide />}>
        <RelatedPosts post={post} lang={lang} />
      </Suspense>
      <Newsletter />
    </main>
  );
}

/**
 * The post's category list (news included), its archive path and the "और …" heading: up to 100 posts (cached; shared
 * by previous / next and the "और लेख" list). Null when the post has no listable category; `{ failed: true }` when the fetch failed.
 */
async function categoryPosts(post: FullPost, lang: Lang) {
  if (!post.category) return null;
  let ids: number[];
  let path: string;
  let heading: string;
  if (post.category.slug === NEWS.slug) {
    ids = [NEWS.id];
    path = NEWS.path;
    heading = ARTICLE_COPY[lang].moreNews;
  } else {
    const route = routeBySlug(post.category.slug);
    if (!route) return null;
    ids = categoryIdsFor(route);
    path = route.path;
    heading = ARTICLE_COPY[lang].moreOf(categoryName(route.slug, lang, route.name, "title"));
  }
  const res = await safeResult(getPostsPage(ids, 1, 100));
  return res.ok ? { failed: false as const, path, heading, page: res.data } : { failed: true as const, path, heading };
}

/** "पिछला लेख / अगला लेख" cards from the category list. */
async function PostNeighbours({ post, lang }: { post: FullPost; lang: Lang }) {
  const found = await categoryPosts(post, lang);
  if (!found || found.failed) return null;
  const { prev, next } = await neighboursFor(neighbours(found.page.posts, post.id), lang);
  const copy = ARTICLE_COPY[lang];
  return (
    <PrevNext
      prev={prev}
      next={next}
      labels={{ prev: copy.previousArticle, next: copy.nextArticle, nav: copy.previousNextArticle }}
      lang={lang}
    />
  );
}

/** "<category> के और लेख" list (4 other posts of the category) for the band above the newsletter. */
async function RelatedPosts({ post, lang }: { post: FullPost; lang: Lang }) {
  const found = await categoryPosts(post, lang);
  if (!found) return null;
  if (found.failed) {
    // Request-time only: keeps a failed fetch out of the prerendered static shell.
    await connection();
    return <MoreList lang={lang} heading={found.heading} allHref={`/${found.path}/`} total={0} posts={[]} wide failed />;
  }
  const { path, heading, page } = found;
  const posts = await cardsFor(page.posts.filter((p) => p.id !== post.id).slice(0, 4), lang);
  return <MoreList lang={lang} heading={heading} allHref={`/${path}/`} total={page.total} posts={posts} wide />;
}
