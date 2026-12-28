import Link from "next/link";
import { connection } from "next/server";
import Image from "next/image";
import { CATEGORY_COPY } from "@/lib/category-copy";
import { CATEGORY_ROUTES, categoryIdsFor, siteHref } from "@/lib/routes";
import type { CategoryRoute } from "@/lib/routes";
import { getCategoryCounts, getPostsPage, stripTags } from "@/lib/wordpress";
import { getLatestVideos } from "@/lib/youtube";
import { formatDate } from "@/lib/format";
import { ARTICLE_COPY } from "@/lib/article-copy";
import { cardsFor } from "@/lib/english-cards";
import { HOME_COPY } from "@/lib/home-copy";
import { CATEGORY_PAGE_COPY, LIST_COPY, SUBTOPIC_DESC } from "@/lib/page-copy";
import { hindiLang } from "@/lib/text-lang";
import { safe, safeResult } from "@/lib/safe";
import { EMPTY_COPY, HUB } from "@/lib/state-copy";
import { LINKS } from "./links";
import { IntroCard } from "./IntroCard";
import { Container } from "./SectionHeading";
import { categoryLabel } from "./home/HomeSections";
import { ArticleCard, Thumb, cleanTitle, lift } from "./ArticleCard";
import { CHILD_ORDER, categoryName } from "@/lib/category-names";
import { Newsletter } from "./Newsletter";
import { StateEmpty, StateError } from "./StateViews";
import { localHref, type Lang } from "@/lib/english-path";

const stripEmoji = (t: string) => t.replace(/[\p{Extended_Pictographic}️‍]/gu, "").replace(/\s{2,}/g, " ").trim();
async function SubCategoryCards({ route, lang }: { route: CategoryRoute; lang: Lang }) {
  const children = (CHILD_ORDER[route.path] ?? route.children).map((p) => CATEGORY_ROUTES[p]);
  const counts = await safe(getCategoryCounts(), null);
  return (
    <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 md:grid-cols-3">
      {children.map((child) => (
        <li key={child.path} className="flex">
          <Link
            href={localHref(`/${child.path}/`, lang)}
            className={`flex w-full min-w-0 flex-col gap-1.5 rounded-2xl border border-hz-rule bg-white p-6 no-underline ${lift}`}
          >
            <span className="flex items-baseline justify-between gap-3">
              <span className="font-hz-display text-[26px] text-bz-brown">{categoryName(child.slug, lang, child.name, "title")}</span>
              {counts?.[child.id] !== undefined && (
                <span className="whitespace-nowrap text-sm font-bold text-hz-link">{LIST_COPY[lang].articleCount(counts[child.id])}</span>
              )}
            </span>
            <span className="text-base leading-[1.6] text-hz-body">{SUBTOPIC_DESC[lang][child.slug]}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function LatestArticles({ route, lang }: { route: CategoryRoute; lang: Lang }) {
  const copy = CATEGORY_COPY[lang][route.slug];
  const words = CATEGORY_PAGE_COPY[lang];
  const res = await safeResult(getPostsPage(categoryIdsFor(route), 1, 7));
  if (!res.ok) {
    // Request-time only: keeps a failed fetch out of the prerendered static shell.
    await connection();
    return <StateError lang={lang} />;
  }
  const { total } = res.data;
  const [featured, ...rest] = await cardsFor(res.data.posts, lang);
  if (!featured) return <StateEmpty lang={lang} message={EMPTY_COPY[lang].category} hub={HUB[lang].explore} />;
  const label = categoryLabel(featured.category, lang);
  return (
        <>
          <a href={siteHref(featured.link, lang)} className="group flex flex-wrap items-center gap-8 active:scale-[0.99] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong">
            <div className="relative aspect-video min-w-0 flex-[3_1_420px] overflow-hidden rounded-xl bg-hz-band">
              <Thumb post={featured} sizes="(min-width:1024px) 760px, 100vw" priority lang={lang} />
            </div>
            <span className="flex min-w-0 flex-[2_1_320px] flex-col gap-2.5">
              {label && <span className="text-[13px] font-bold tracking-[0.06em] text-hz-link">{label}</span>}
              <span lang={hindiLang(featured.title, lang)} className="font-hz-display text-2xl leading-[1.3] text-hz-ink group-hover:text-hz-link md:text-[30px]">{cleanTitle(featured.title)}</span>
              {featured.excerpt && <span lang={hindiLang(featured.excerpt, lang)} className="line-clamp-3 text-base leading-[1.65] text-hz-body">{featured.excerpt}</span>}
              <span className="text-sm text-hz-caption">{formatDate(featured.date, lang)}</span>
            </span>
          </a>
          {rest.length > 0 && (
            <div className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((p) => (
                <ArticleCard key={p.id} post={p} lang={lang} priority={false} />
              ))}
            </div>
          )}
          <div className="flex justify-center">
            <Link
              href={localHref(`/explore/?cat=${route.slug}`, lang)}
              className="flex h-12 items-center rounded-xl border-2 border-bz-brown px-8 text-base font-bold text-bz-brown no-underline hover:bg-bz-brown hover:text-hz-page active:scale-[0.97] motion-safe:transition-[scale,background-color,color] motion-safe:duration-150 motion-safe:ease-out-strong"
            >
              {total > 0 ? words.allOf(copy.label, total) : words.seeAll}
            </Link>
          </div>
        </>
  );
}

async function VideoBand({ lang }: { lang: Lang }) {
  const words = CATEGORY_PAGE_COPY[lang];
  const video = (await safe(getLatestVideos(1), []))[0];
  if (!video) return null;
  const title = stripEmoji(video.title);
  return (
    <section aria-label={words.latestVideo} className="bg-[#3A2414] text-[#F3E7D3]">
      <Container className="flex flex-wrap items-center gap-8 py-6 md:py-10">
        <a
          href={video.url}
          target="_blank"
          rel="noopener"
          aria-label={HOME_COPY[lang].video.play(title)}
          className="group relative block aspect-video min-w-0 flex-[3_1_420px] overflow-hidden rounded-xl active:scale-[0.99] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong"
        >
          <Image src={video.thumbnail} alt="" fill sizes="(min-width:1024px) 760px, 100vw" className="object-cover" />
          <span className="absolute left-1/2 top-1/2 flex size-[68px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-bz-saffron motion-safe:transition-[scale] motion-safe:duration-200 motion-safe:ease-out-strong group-hover:scale-105">
            <svg aria-hidden width="26" height="26" viewBox="0 0 24 24" fill="#2B1A0E">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
          <span className="sr-only">{words.watchNewTab}</span>
        </a>
        <div className="flex min-w-0 flex-[2_1_300px] flex-col gap-3">
          <span className="text-[13px] font-bold tracking-[0.06em] text-[#F4A300]">{words.latestVideo}</span>
          <h2 lang={hindiLang(title, lang)} className="font-hz-display text-2xl font-normal leading-[1.3] text-white md:text-[30px]">{title}</h2>
          <Link href={localHref(LINKS.videos, lang)} className="inline-flex min-h-11 items-center self-start py-2.5 text-base font-bold text-[#F4A300] hover:underline">
            {words.allVideos}
          </Link>
        </div>
      </Container>
    </section>
  );
}

export function SectionHub({ route, lang }: { route: CategoryRoute; lang: Lang }) {
  const copy = CATEGORY_COPY[lang][route.slug];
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
            <span>{copy.title}</span>
          </nav>
          <h1 className="font-hz-display text-[32px] font-normal leading-[1.2] text-bz-brown md:text-[44px]">{copy.title}</h1>
          <p className="max-w-[720px] text-[17px] leading-[1.7] text-hz-body">{stripTags(copy.desc)}</p>
        </Container>
      </section>
      <Container className="py-6 md:py-10">
          <SubCategoryCards route={route} lang={lang} />
      </Container>
      <Container className="flex flex-col gap-8 pb-10 pt-2 md:pb-16">
        <h2 className="border-b-2 border-bz-brown pb-2.5 font-hz-display text-[26px] font-normal text-bz-brown md:text-[32px]">{CATEGORY_PAGE_COPY[lang].latest}</h2>
        <LatestArticles route={route} lang={lang} />
      </Container>
      <IntroCard intro={copy.intro} more={copy.more} lang={lang} />
        <VideoBand lang={lang} />
      <Newsletter />
    </main>
  );
}
