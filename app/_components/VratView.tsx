import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { tocLabel } from "@/lib/article";
import { ARTICLE_COPY } from "@/lib/article-copy";
import { cardsFor, neighboursFor } from "@/lib/english-cards";
import { localHref } from "@/lib/english-path";
import { postCover, vratBody } from "@/lib/post-body";
import { hindiOnlyTitle } from "@/lib/post-html";
import { formatDate } from "@/lib/format";
import { ekadashiInfo, inCalendarOrder } from "@/lib/ekadashi";
import { PANCHANG_WORDS } from "@/lib/panchang-words";
import { getVratRoute, localPath, siteHref } from "@/lib/routes";
import { englishUrl } from "@/lib/seo";
import { hindiLang } from "@/lib/text-lang";
import { VRAT_COPY, VRAT_PAGE_COPY } from "@/lib/vrat-copy";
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
import { getLang } from "@/lib/lang";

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
 * ("सालभर की 24 एकादशियाँ", in English "... of the year"). Cut the body there (or at the first child title, if that heading
 * is gone) so the real list can be rendered in its place; the heading text is kept for it.
 */
function cutChildGrid(html: string, children: Post[]): { html: string; heading: string | null } {
  const h = html.match(/<h2[^>]*>([^<]*(?:सालभर|of the year|throughout the year|all year|year-round)[^<]*)<\/h2>/i);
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
  const lang = await getLang();
  const copy = VRAT_PAGE_COPY[lang];
  const words = ARTICLE_COPY[lang];
  const route = post.category ? getVratRoute(post.category.slug) : undefined;
  const names = route ? VRAT_COPY[lang][route.path] : undefined;
  const title = hindiOnlyTitle(post.title);
  const child = await childContext(post);
  // A parent katha (Ekadashi) lists its children; a child has none, so skip the request.
  const hindiChildren = child ? [] : inCalendarOrder(await safe(getVratChildren(post.id), []));
  const children = await cardsFor(hindiChildren, lang);
  const body = vratBody(post, lang);
  // The Elementor grid is cut by the children's Hindi titles (that is what the body carries); the English page cuts at its heading.
  const cut = children.length > 0 ? cutChildGrid(body.html, hindiChildren) : { html: body.html, heading: null };
  const html = cut.html;
  // contents from the body's headings, only those still in the cut body (h2s if there are any)
  const present = body.toc.filter((t) => html.includes(`id="${t.id}"`));
  const h2s = present.filter((t) => t.level === 2);
  const tocItems = (h2s.length > 0 ? h2s : present).map((t) => ({ id: t.id, title: tocLabel(t.text) }));
  const { posts, total, failed } = child
    ? { posts: child.siblings, total: child.siblings.length, failed: false }
    : await siblings(route);
  const { prev, next } = await neighboursFor(neighbours(posts, post.id), lang);
  const more = child ? wrapAfter(posts, post.id, 4) : posts.filter((p) => p.id !== post.id).slice(0, 4);
  const shownMore = await cardsFor(more, lang);
  const banner = postCover(post);
  const [shownParent] = child ? await cardsFor([child.parent], lang) : [];
  const parentTitle = shownParent ? hindiOnlyTitle(shownParent.title) : null;
  const parentHref = child ? siteHref(child.parent.link, lang) : null;
  const english = lang === "en";

  return (
    <main id="main" lang={english ? "en" : undefined} className="flex-1 bg-hz-page font-hz-text text-hz-ink">
      <section className="border-b border-hz-rule bg-hz-band">
        <div className="mx-auto flex w-full max-w-[1332px] flex-col gap-3 px-4 pb-6 pt-5 md:pb-9 md:pt-10">
          <nav aria-label={words.breadcrumb} className="flex flex-wrap gap-2 text-sm text-hz-caption">
            <Link href={localHref("/", lang)} className="text-hz-caption underline underline-offset-2 hover:text-hz-link">
              {words.home}
            </Link>
            <span aria-hidden>/</span>
            <Link href={localHref("/vrat-katha/", lang)} className="text-hz-caption underline underline-offset-2 hover:text-hz-link">
              {copy.hub.name}
            </Link>
            {child && parentHref && (
              <>
                <span aria-hidden>/</span>
                <Link href={parentHref} lang={hindiLang(parentTitle ?? "", lang)} className="text-hz-caption underline underline-offset-2 hover:text-hz-link">
                  {parentTitle}
                </Link>
              </>
            )}
            {!child && route && names && (
              <>
                <span aria-hidden>/</span>
                <Link href={localHref(`/${route.path}/`, lang)} className="text-hz-caption underline underline-offset-2 hover:text-hz-link">
                  {names.heading}
                </Link>
              </>
            )}
          </nav>
          <h1 lang={hindiLang(title, lang)} className="text-balance font-hz-display text-[32px] font-normal leading-[1.25] text-bz-brown md:text-[46px]">{title}</h1>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[15px] text-hz-body">
            {child ? <span lang={hindiLang(parentTitle ?? "", lang)}>{parentTitle}</span> : names && <span>{names.heading}</span>}
            {child?.info && <span>{PANCHANG_WORDS[lang].monthPaksha(PANCHANG_WORDS[lang].months[child.info.month], PANCHANG_WORDS[lang].paksha[child.info.paksha])}</span>}
            <span>
              {copy.view.updated} <time dateTime={post.modified}>{formatDate(post.modified, lang)}</time>
            </span>
            <span>{words.readTime(readingMinutes(html))}</span>
          </div>
          {!english && <ListenBar targetId="katha-body" title={title} available={Boolean(stripTags(html).trim())} />}
        </div>
      </section>

      {banner && (
        <div className="mx-auto w-full max-w-[1332px] px-4 pt-6 md:pt-10">
          <Image
            src={banner}
            alt={post.image?.alt ?? ""}
            lang={hindiLang(post.image?.alt ?? "", lang)}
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
        tocLabel={words.toc}
        asideLabel={words.aside}
        lang={lang}
        aside={
          <Suspense fallback={null}>
            <PanchangCompact lang={lang} aside />
          </Suspense>
        }
        after={
          children.length > 0 ? (
            <div className="flex flex-col gap-6">
              <Suspense fallback={null}>
                <NextEkadashi items={children} lang={lang} />
              </Suspense>
              <EkadashiCalendar heading={cut.heading ?? copy.ekadashi.heading} items={children} lang={lang} />
            </div>
          ) : undefined
        }
        end={
          <div className="flex flex-col gap-6">
            <ShareRow
              label={copy.view.share}
              copy={{ copyLink: words.copyLink, linkCopied: words.linkCopied }}
              url={english ? englishUrl(post.link) : post.link}
              title={title}
            />
            <PrevNext
              prev={prev}
              next={next}
              labels={{ prev: copy.view.prev, next: copy.view.next, nav: copy.view.prevNext }}
              lang={lang}
            />
          </div>
        }
      >
        <div id="katha-body">
          <ArticleBody html={html} className="hz-prose hz-katha" />
        </div>
      </ReadingLayout>

      {child && parentHref && (
        <MoreList lang={lang}
          wide
          heading={child.info ? copy.view.upcoming : copy.view.moreOf(parentTitle ?? "")}
          allHref={parentHref}
          total={total}
          posts={shownMore}
        />
      )}
      {!child && route && names && (
        <MoreList lang={lang}
          wide
          heading={names.more}
          allHref={`/${route.path}/`}
          total={total}
          posts={shownMore}
          failed={failed}
        />
      )}
      <Newsletter />
    </main>
  );
}
