import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { tocLabel } from "@/lib/article";
import { postCover, vratBody } from "@/lib/post-body";
import { hindiOnlyTitle } from "@/lib/post-html";
import { formatDateHi } from "@/lib/format";
import { ekadashiInfo, inCalendarOrder } from "@/lib/ekadashi";
import { getVratRoute, localPath } from "@/lib/routes";
import type { VratRoute } from "@/lib/routes";
import { safe, safeResult } from "@/lib/safe";
import { getVratByIds, getVratChildren, getVratPage, stripTags } from "@/lib/wordpress";
import type { FullPost, Post } from "@/lib/wordpress";
import { ArticleBody } from "./ArticleBody";
import { EkadashiCalendar, NextEkadashi } from "./EkadashiCalendar";
import { PanchangCompact } from "./home/HomeSections";
import { ListenBar } from "./ListenBar";
import { MoreList } from "./MoreList";
import { Newsletter } from "./Newsletter";
import { PrevNext, ShareRow, neighbours } from "./ArticleEnd";
import { ReadingLayout } from "./ReadingLayout";

/** "<x> की और कथाएँ" heading for the list under a katha, per vrat category. */
const MORE_HEADING: Record<string, string> = {
  "weekly-vrat-katha": "साप्ताहिक व्रत की और कथाएँ",
  "masik-vrat-katha": "मासिक व्रत की और कथाएँ",
  "amavasya-vrat-katha": "अमावस्या की और कथाएँ",
  "special-festivals-vrat-katha": "विशेष पर्वों की और कथाएँ",
  "navratri-vrat-katha": "नवरात्रि की और कथाएँ",
  "special-sadhana-vrat-katha": "विशेष साधना की और कथाएँ",
};

/** The `count` items after `id`, wrapping round to the start (the next Ekadashis in the year). */
function wrapAfter<T extends { id: number }>(items: T[], id: number, count: number): T[] {
  const at = items.findIndex((p) => p.id === id);
  if (at < 0) return items.slice(0, count);
  return Array.from({ length: Math.min(count, items.length - 1) }, (_, i) => items[(at + 1 + i) % items.length]);
}

const readingMinutes = (html: string) => Math.max(1, Math.round(stripTags(html).split(/\s+/).filter(Boolean).length / 200));

/** Up to 100 kathas of the category (for previous / next and the "और कथाएँ" list); `failed` when the fetch failed (posts empty). */
async function siblings(route: VratRoute | undefined): Promise<{ posts: Post[]; total: number; failed: boolean }> {
  if (!route) return { posts: [], total: 0, failed: false };
  const res = await safeResult(getVratPage(route.id, 1, 100));
  if (!res.ok) return { posts: [], total: 0, failed: true };
  return { posts: res.data.posts, total: res.data.total || res.data.posts.length, failed: false };
}

/**
 * WordPress's Elementor grid of child kathas comes through as broken, link-less text after the list heading
 * ("सालभर की 24 एकादशियाँ"). Cut the body there (or at the first child title, if that heading is gone) so the
 * real list can be rendered in its place; the heading text is kept for it.
 */
function cutChildGrid(html: string, children: Post[]): { html: string; heading: string | null } {
  const h = html.match(/<h2[^>]*>([^<]*सालभर[^<]*)<\/h2>/);
  if (h?.index !== undefined) return { html: html.slice(0, h.index), heading: stripTags(h[1]) };
  const at = children
    .map((c) => html.indexOf(`<p>${c.title}</p>`))
    .filter((i) => i >= 0)
    .sort((a, b) => a - b)[0];
  return { html: at === undefined ? html : html.slice(0, at), heading: null };
}

/** Parent katha, calendar-ordered siblings and month / paksha of a child katha (/vrat-katha/<parent>/<child>). */
async function childContext(post: FullPost) {
  const isChild = post.parent > 0 && localPath(post.link).split("/").filter(Boolean).length === 3;
  if (!isChild) return null;
  const [parents, sibs] = await Promise.all([safe(getVratByIds([post.parent]), []), safe(getVratChildren(post.parent), [])]);
  const parent = parents[0];
  if (!parent) return null;
  return { parent, siblings: inCalendarOrder(sibs), info: ekadashiInfo(post.slug) };
}

/**
 * Vrat katha detail: cream head band (breadcrumb, title, meta, "कथा सुनें" reader), banner, today's panchang,
 * the katha in a narrow reading column with a contents list and the panchang beside it, share row, previous / next katha and more kathas of the category.
 */
export async function VratView({ post }: { post: FullPost }) {
  const route = post.category ? getVratRoute(post.category.slug) : undefined;
  const title = hindiOnlyTitle(post.title);
  const child = await childContext(post);
  // A parent katha (Ekadashi) lists its children; a child has none, so skip the request.
  const children = child ? [] : inCalendarOrder(await safe(getVratChildren(post.id), []));
  const body = vratBody(post);
  const cut = children.length > 0 ? cutChildGrid(body.html, children) : { html: body.html, heading: null };
  const html = cut.html;
  // contents from the body's headings, only those still in the cut body (h2s if there are any)
  const present = body.toc.filter((t) => html.includes(`id="${t.id}"`));
  const h2s = present.filter((t) => t.level === 2);
  const tocItems = (h2s.length > 0 ? h2s : present).map((t) => ({ id: t.id, title: tocLabel(t.text) }));
  const { posts, total, failed } = child
    ? { posts: child.siblings, total: child.siblings.length, failed: false }
    : await siblings(route);
  const { prev, next } = neighbours(posts, post.id);
  const more = child ? wrapAfter(posts, post.id, 4) : posts.filter((p) => p.id !== post.id).slice(0, 4);
  const banner = postCover(post);
  const parentTitle = child ? hindiOnlyTitle(child.parent.title) : null;
  const parentHref = child ? localPath(child.parent.link) : null;

  return (
    <main id="main" className="flex-1 bg-hz-page font-hz-text text-hz-ink">
      <section className="border-b border-hz-rule bg-hz-band">
        <div className="mx-auto flex w-full max-w-[1332px] flex-col gap-3 px-4 pb-6 pt-5 md:pb-9 md:pt-10">
          <nav aria-label="ब्रेडक्रम्ब" className="flex flex-wrap gap-2 text-sm text-hz-caption">
            <Link href="/" className="text-hz-caption underline underline-offset-2 hover:text-hz-link">
              होम
            </Link>
            <span aria-hidden>/</span>
            <Link href="/vrat-katha/" className="text-hz-caption underline underline-offset-2 hover:text-hz-link">
              व्रत कथा
            </Link>
            {child && parentHref && (
              <>
                <span aria-hidden>/</span>
                <Link href={parentHref} className="text-hz-caption underline underline-offset-2 hover:text-hz-link">
                  {parentTitle}
                </Link>
              </>
            )}
            {!child && route && (
              <>
                <span aria-hidden>/</span>
                <Link href={`/${route.path}/`} className="text-hz-caption underline underline-offset-2 hover:text-hz-link">
                  {route.heading}
                </Link>
              </>
            )}
          </nav>
          <h1 className="text-balance font-hz-display text-[32px] font-normal leading-[1.25] text-bz-brown md:text-[46px]">{title}</h1>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[15px] text-hz-body">
            {child ? <span>{parentTitle}</span> : route && <span>{route.heading}</span>}
            {child?.info && (
              <span>
                {child.info.month} मास, {child.info.paksha} पक्ष
              </span>
            )}
            <span>
              अपडेट: <time dateTime={post.modified}>{formatDateHi(post.modified)}</time>
            </span>
            <span>{readingMinutes(html)} मिनट में पढ़ें</span>
          </div>
          <ListenBar targetId="katha-body" title={title} available={Boolean(stripTags(html).trim())} />
        </div>
      </section>

      {banner && (
        <div className="mx-auto w-full max-w-[1332px] px-4 pt-6 md:pt-10">
          <Image
            src={banner}
            alt={post.image?.alt ?? ""}
            width={post.image?.width ?? 768}
            height={post.image?.height ?? 221}
            priority
            sizes="(min-width:1332px) 1300px, 100vw"
            className="h-auto w-full rounded-xl bg-hz-rule"
          />
        </div>
      )}

      <ReadingLayout
        toc={tocItems}
        aside={
          <Suspense fallback={null}>
            <PanchangCompact aside />
          </Suspense>
        }
        after={
          children.length > 0 ? (
            <div className="flex flex-col gap-6">
              <Suspense fallback={null}>
                <NextEkadashi items={children} />
              </Suspense>
              <EkadashiCalendar heading={cut.heading ?? "सालभर की एकादशियाँ"} items={children} />
            </div>
          ) : undefined
        }
        end={
          <div className="flex flex-col gap-6">
            <ShareRow label="यह कथा भेजें" url={post.link} title={title} />
            <PrevNext prev={prev} next={next} labels={{ prev: "पिछली कथा", next: "अगली कथा", nav: "पिछली और अगली कथा" }} />
          </div>
        }
      >
        <div id="katha-body">
          <ArticleBody html={html} className="hz-prose hz-katha" />
        </div>
      </ReadingLayout>

      {child && parentHref && (
        <MoreList
          wide
          heading={child.info ? "आगे आने वाली एकादशियाँ" : `${parentTitle}: और कथाएँ`}
          allHref={parentHref}
          total={total}
          posts={more}
        />
      )}
      {!child && route && (
        <MoreList
          wide
          heading={MORE_HEADING[route.path] ?? `${route.heading}: और कथाएँ`}
          allHref={`/${route.path}/`}
          total={total}
          posts={more}
          failed={failed}
        />
      )}
      <Newsletter />
    </main>
  );
}
