import { Suspense } from "react";
import { connection } from "next/server";
import Image from "next/image";
import Link from "next/link";
import { SUB_NAME } from "@/lib/category-names";
import { formatDateHi } from "@/lib/format";
import { tocLabel } from "@/lib/article";
import { postBody, postCover } from "@/lib/post-body";
import { dropTitleGloss, hindiOnlyTitle } from "@/lib/post-html";
import {
  CATEGORY_ROUTES,
  NEWS,
  categoryIdsFor,
  routeBySlug,
} from "@/lib/routes";
import type { CategoryRoute } from "@/lib/routes";
import { getSeoHead } from "@/lib/seo";
import { safeResult } from "@/lib/safe";
import { getPostsPage, stripTags } from "@/lib/wordpress";
import type { FullPost } from "@/lib/wordpress";
import { ArticleBody } from "./ArticleBody";
import { MoreList } from "./MoreList";
import { MoreListSkeleton } from "./Skeletons";
import { Newsletter } from "./Newsletter";
import { CATEGORY_HI, PanchangCompact } from "./home/HomeSections";
import { ListenBar } from "./ListenBar";
import { VideoFacades } from "./VideoFacades";
import { AuthorBox } from "./AuthorBox";
import { ReadingLayout } from "./ReadingLayout";
import { PrevNext, ShareRow, neighbours } from "./ArticleEnd";

type Crumb = { label: string; href: string };

/** Hindi labels the design uses for pillars and sub-categories (WordPress names are English). */
const PILLAR_HI: Record<string, string> = {
  mythology: "हिंदू माइथोलॉजी",
  heritage: "हैरिटेज",
  culture: "कल्चर",
};
const hindiName = (route: CategoryRoute) =>
  PILLAR_HI[route.slug] ??
  SUB_NAME[route.slug] ??
  CATEGORY_HI[route.slug] ??
  route.name;

/** होम / pillar / category, from the post's primary category. */
function crumbsFor(post: FullPost): Crumb[] {
  const crumbs: Crumb[] = [{ label: "होम", href: "/" }];
  if (!post.category) return crumbs;
  if (post.category.slug === NEWS.slug)
    return [...crumbs, { label: "न्यूज़", href: "/news/" }];
  const route = routeBySlug(post.category.slug);
  if (!route) return crumbs;
  const parent = route.parent ? CATEGORY_ROUTES[route.parent] : undefined;
  if (parent)
    crumbs.push({ label: hindiName(parent), href: `/${parent.path}/` });
  crumbs.push({ label: hindiName(route), href: `/${route.path}/` });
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
 */
export async function PostView({ post }: { post: FullPost }) {
  const seo = (await getSeoHead(post.link))?.description ?? post.excerpt;
  const dek = seo ? dropTitleGloss(seo, post.title) : seo;
  const cover = postCover(post);
  const { html, toc } = postBody(post);
  const h2s = toc.filter((t) => t.level === 2);
  const tocItems = (h2s.length > 0 ? h2s : toc).map((t) => ({ id: t.id, title: tocLabel(t.text) }));
  const crumbs = crumbsFor(post);
  const title = hindiOnlyTitle(post.title);

  return (
    <main id="main" className="flex-1 bg-hz-page font-hz-text text-hz-ink">
      {/* head: cream band with the listen bar */}
      <section className="border-b border-hz-rule bg-hz-band">
        <div className="mx-auto flex w-full max-w-[1332px] flex-col gap-3.5 px-4 pb-6 pt-5 md:pb-9 md:pt-10">
          <nav
            aria-label="ब्रेडक्रम्ब"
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
          <h1 className="max-w-[860px] text-balance font-hz-display text-[28px] font-normal leading-[1.25] text-hz-ink md:text-[42px]">
            {title}
          </h1>
          {dek && (
            <p className="max-w-[760px] text-[17px] leading-[1.6] text-hz-body md:text-xl">
              {dek}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 border-y border-hz-rule py-2.5">
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 text-[15px] text-hz-body">
              {post.author && (
                <Link
                  href={`/author/${post.author.slug}/`}
                  className="py-2.5 font-bold text-hz-ink underline underline-offset-2 hover:text-hz-link"
                >
                  {post.author.name}
                </Link>
              )}
              <time dateTime={post.date}>{formatDateHi(post.date)}</time>
              <span>{readingMinutes(html)} मिनट में पढ़ें</span>
            </div>
          </div>
          {stripTags(html) && <ListenBar targetId="post-body" title={title} label="लेख सुनें" />}
        </div>
      </section>

      {/* cover */}
      {cover && (
        <div className="mx-auto w-full max-w-[1332px] px-4 pt-6 md:pt-10">
          <div className="relative aspect-video overflow-hidden rounded-xl bg-hz-band md:aspect-[16/5]">
            <Image
              src={cover}
              alt={post.image?.alt ?? ""}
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
        aside={
          <Suspense fallback={null}>
            <PanchangCompact aside />
          </Suspense>
        }
        end={
          <div className="flex flex-col gap-6">
            <VideoFacades />
            <ShareRow label="यह लेख भेजें" url={post.link} title={title} />
            <Suspense fallback={null}>
              <PostNeighbours post={post} />
            </Suspense>
            {post.author && <AuthorBox author={post.author} />}
          </div>
        }
      >
        <div id="post-body">
          <ArticleBody html={html} className="hz-prose" />
        </div>
      </ReadingLayout>

      <Suspense fallback={<MoreListSkeleton wide />}>
        <RelatedPosts post={post} />
      </Suspense>
      <Newsletter />
    </main>
  );
}

/**
 * The post's category list (news included), its archive path and the "और …" heading: up to 100 posts (cached; shared
 * by previous / next and the "और लेख" list). Null when the post has no listable category; `{ failed: true }` when the fetch failed.
 */
async function categoryPosts(post: FullPost) {
  if (!post.category) return null;
  let ids: number[];
  let path: string;
  let heading: string;
  if (post.category.slug === NEWS.slug) {
    ids = [NEWS.id];
    path = NEWS.path;
    heading = "और खबरें";
  } else {
    const route = routeBySlug(post.category.slug);
    if (!route) return null;
    ids = categoryIdsFor(route);
    path = route.path;
    heading = `${hindiName(route)} के और लेख`;
  }
  const res = await safeResult(getPostsPage(ids, 1, 100));
  return res.ok ? { failed: false as const, path, heading, page: res.data } : { failed: true as const, path, heading };
}

/** "पिछला लेख / अगला लेख" cards from the category list. */
async function PostNeighbours({ post }: { post: FullPost }) {
  const found = await categoryPosts(post);
  if (!found || found.failed) return null;
  const { prev, next } = neighbours(found.page.posts, post.id);
  return <PrevNext prev={prev} next={next} labels={{ prev: "पिछला लेख", next: "अगला लेख", nav: "पिछला और अगला लेख" }} />;
}

/** "<category> के और लेख" list (4 other posts of the category) for the band above the newsletter. */
async function RelatedPosts({ post }: { post: FullPost }) {
  const found = await categoryPosts(post);
  if (!found) return null;
  if (found.failed) {
    // Request-time only: keeps a failed fetch out of the prerendered static shell.
    await connection();
    return <MoreList heading={found.heading} allHref={`/${found.path}/`} total={0} posts={[]} wide failed />;
  }
  const { path, heading, page } = found;
  const posts = page.posts.filter((p) => p.id !== post.id).slice(0, 4);
  return <MoreList heading={heading} allHref={`/${path}/`} total={page.total} posts={posts} wide />;
}
