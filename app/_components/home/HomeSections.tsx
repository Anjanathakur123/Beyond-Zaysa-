import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import {
  CATEGORY_IDS,
  getLatestPosts,
  getPosts,
  getVratBySlug,
  getWebStories,
} from "@/lib/wordpress";
import type { Post } from "@/lib/wordpress";
import { categoryName } from "@/lib/category-names";
import { localHref, type Lang } from "@/lib/english-path";
import { cardsFor } from "@/lib/english-cards";
import { formatDate } from "@/lib/format";
import { HOME_COPY } from "@/lib/home-copy";
import { PANCHANG_WORDS } from "@/lib/panchang-words";
import { getTodayTithi, getUpcomingVrats, todayIst } from "@/lib/smriti";
import { getLatestVideos } from "@/lib/youtube";
import { getMostReadPosts } from "@/lib/popular";
import { siteHref } from "@/lib/routes";
import { safe } from "@/lib/safe";
import { hindiLang } from "@/lib/text-lang";
import { LINKS } from "../links";
import { Container } from "../SectionHeading";
import { StoryCarousel } from "./StoryCarousel";

/*
 * Home page, v2 card layout: Tiro Devanagari Hindi headings, Mukta text, brown / saffron palette
 * (hz-* tokens in globals.css). Every section is its own async server component; the page shows a full-page skeleton until all are ready. Note: globals.css forces h1-h4 to the Avenue font, so every
 * heading here carries font-hz-display or font-hz-text explicitly.
 */

/** Hover lift for card / box links (hover is gated to real pointers by Tailwind v4), press feedback on all. */
const lift =
  "motion-safe:transition-[translate,box-shadow,border-color,scale] motion-safe:duration-200 motion-safe:ease-out-strong hover:-translate-y-0.5 hover:border-hz-rule-strong hover:shadow-[0_10px_24px_-12px_rgba(74,48,27,0.35)] active:scale-[0.98]";
/** Same, for borderless overlay cards (no border colour to change). */
const liftPlain =
  "motion-safe:transition-[translate,box-shadow,scale] motion-safe:duration-200 motion-safe:ease-out-strong hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-12px_rgba(74,48,27,0.35)] active:scale-[0.98]";

/** The category pill text of a post in `lang` (the design's own names, the WordPress name for an unknown category). */
export const categoryLabel = (c: Post["category"], lang: Lang) => (c ? categoryName(c.slug, lang, c.name) : null);

/** YouTube titles carry emoji; the design never shows them. */
const stripEmoji = (t: string) => t.replace(/[\p{Extended_Pictographic}️‍]/gu, "").replace(/\s{2,}/g, " ").trim();
const sectionTitle = "m-0 font-hz-display text-[26px] font-normal leading-[1.3] text-bz-brown md:text-[32px]";
const moreLink = "whitespace-nowrap py-2.5 text-[15px] font-semibold text-hz-link hover:underline";
/** Boxed band used by the panchang, editor's picks and latest news sections. */
const band = "rounded-[20px] border border-hz-rule bg-hz-band p-5 md:p-8";

/** Section heading row: Tiro title on the left, "सभी ..." link on the right. */
function SectionHead({
  id,
  title,
  href,
  linkLabel,
  tone = "light",
}: {
  id: string;
  title: string;
  href: string;
  linkLabel: string;
  tone?: "light" | "dark";
}) {
  const dark = tone === "dark";
  return (
    <div className="flex items-baseline justify-between gap-4">
      <h2 id={id} className={`${sectionTitle} ${dark ? "!text-hz-page" : ""}`}>
        {title}
      </h2>
      <Link href={href} className={`${moreLink} ${dark ? "!text-[#FBD47A]" : ""}`}>
        {linkLabel}
      </Link>
    </div>
  );
}

/** Fill image inside a relatively positioned, aspect-sized box. Falls back to a cream box with the Om glyph. */
function PostFill({ post, sizes, priority = false, lang }: { post: Post; sizes: string; priority?: boolean; lang: Lang }) {
  return post.image ? (
    <Image src={post.image.src} alt={post.image.alt} lang={hindiLang(post.image.alt, lang)} fill sizes={sizes} priority={priority} loading="eager" className="object-cover" />
  ) : (
    <span aria-hidden lang="hi" className="absolute inset-0 flex items-center justify-center bg-hz-band font-hz-display text-4xl text-bz-brown/30">
      ॐ
    </span>
  );
}

function Thumb({ post, sizes, priority = false, className = "", lang }: { post: Post; sizes: string; priority?: boolean; className?: string; lang: Lang }) {
  return (
    <div className={`relative aspect-video overflow-hidden bg-hz-band ${className}`}>
      <PostFill post={post} sizes={sizes} priority={priority} lang={lang} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 1. Trending pill                                                    */
/* ------------------------------------------------------------------ */

export async function TrendingStrip({ lang }: { lang: Lang }) {
  const [top] = await cardsFor(await safe(getPosts([CATEGORY_IDS.news], 1), []), lang);
  if (!top) return null;
  return (
    <Container className="pt-4">
      <div className="flex min-h-12 items-center gap-3 rounded-3xl border border-hz-rule bg-white pl-1.5 pr-2">
        <span className="hz-tag bg-bz-brown text-hz-page">{HOME_COPY[lang].trending}</span>
        <a href={siteHref(top.link, lang)} lang={hindiLang(top.title, lang)} className="min-w-0 truncate py-3 text-[15px] font-semibold text-hz-ink hover:text-hz-link">
          {top.title}
        </a>
      </div>
    </Container>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Lead + two side cards                                            */
/* ------------------------------------------------------------------ */

/** Lead = latest Temples post; the two side stories = latest Hindu Devi Devta and latest Heritage post. */
async function getTopStories(lang: Lang) {
  const first = (ids: readonly number[]) => safe(getPosts([...ids], 1), []).then((l) => l[0]);
  const [lead, gods, heritage] = await Promise.all([first([12]), first([10]), first(CATEGORY_IDS.heritage)]);
  const cards = await cardsFor([lead, gods, heritage].filter((p): p is Post => Boolean(p)), lang);
  return { lead: cards.find((p) => p.id === lead?.id), side: cards.filter((p) => p.id !== lead?.id) };
}

export async function LeadStories({ lang }: { lang: Lang }) {
  const copy = HOME_COPY[lang];
  const { lead, side } = await getTopStories(lang);
  if (!lead) {
    return (
      <Container className="pb-6 pt-4 md:pb-10 md:pt-6">
        <p className="text-hz-body">{copy.noArticles}</p>
      </Container>
    );
  }
  return (
    <Container className="pb-6 pt-4 md:pb-10 md:pt-6">
      <section aria-label={copy.mainStories} className="flex flex-wrap gap-6">
        <a
          href={siteHref(lead.link, lang)}
          lang={hindiLang(`${lead.title} ${lead.excerpt}`, lang)}
          className={`relative block min-w-0 flex-[2_1_520px] overflow-hidden rounded-2xl bg-hz-ink ${liftPlain}`}
        >
          {/* The card can grow taller than 16:10 to match the side column, so the image fills the whole card. */}
          <div aria-hidden className="aspect-[4/5] md:aspect-[16/10]" />
          <div className="absolute inset-0">
            <PostFill post={lead} priority sizes="(min-width: 1024px) 760px, 100vw" lang={lang} />
          </div>
          <span className="hz-tag absolute left-5 top-5 bg-bz-saffron text-hz-ink">{copy.mainArticle}</span>
          <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2.5 bg-linear-to-t from-[rgba(27,15,6,0.95)] from-45% via-[rgba(27,15,6,0.6)] via-75% to-transparent px-[18px] pb-[18px] pt-28 md:px-8 md:pb-8">
            {lead.category && <span className="text-[13px] font-bold tracking-[0.06em] text-[#FBD47A]">{categoryLabel(lead.category, lang)}</span>}
            <h1 className="m-0 text-balance font-hz-display text-[26px] font-normal leading-[1.25] text-hz-page md:text-[40px]">{lead.title}</h1>
            {lead.excerpt && (
              <p className="m-0 line-clamp-3 hidden max-w-[600px] text-[17px] leading-[1.6] text-[#F3E7D3] md:block">{lead.excerpt}</p>
            )}
            <span className="text-sm text-[#F3E7D3]">{formatDate(lead.date, lang)}</span>
          </div>
        </a>
        {side.length > 0 && (
          <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-6">
            {side.map((p) => (
              <a
                key={p.id}
                href={siteHref(p.link, lang)}
                lang={hindiLang(p.title, lang)}
                className={`group flex flex-1 flex-col overflow-hidden rounded-2xl border border-hz-rule bg-white ${lift}`}
              >
                <div className="relative aspect-[2/1] min-h-24 shrink bg-hz-band">
                  <PostFill post={p} sizes="(min-width: 1024px) 380px, 100vw" lang={lang} />
                  {p.category && (
                    <span className="hz-tag absolute left-3.5 top-3.5 bg-hz-page text-bz-brown">
                      {categoryLabel(p.category, lang)}
                    </span>
                  )}
                </div>
                <div className="flex shrink-0 flex-col gap-1.5 px-[18px] pb-[18px] pt-4">
                  <h2 className="m-0 line-clamp-3 font-hz-text text-xl font-semibold leading-[1.4] text-hz-ink group-hover:text-hz-link">{p.title}</h2>
                  <span className="text-sm text-hz-caption">{formatDate(p.date, lang)}</span>
                </div>
              </a>
            ))}
          </div>
        )}
      </section>
    </Container>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Panchang band: today's tiles + upcoming vrats                    */
/* ------------------------------------------------------------------ */

/** Moon disc from the illumination %: lit from the right while waxing (शुक्ल), from the left while waning. */
function MoonDisc({ percent, waxing, lang, size = 96 }: { percent: number; waxing: boolean; lang: Lang; size?: number }) {
  const lit = Math.min(1, Math.max(0, percent / 100));
  const rx = Math.abs(1 - 2 * lit) * 44;
  const outer = waxing ? 1 : 0;
  const inner = lit > 0.5 ? outer : 1 - outer;
  return (
    <svg role="img" aria-label={PANCHANG_WORDS[lang].moonPhase(Math.round(percent))} width={size} height={size} viewBox="0 0 96 96" className="shrink-0">
      <circle cx="48" cy="48" r="44" fill="#4A301B" />
      <path d={`M48 4 A44 44 0 0 ${outer} 48 92 A${rx} 44 0 0 ${inner} 48 4Z`} fill="#F4A300" />
    </svg>
  );
}

function PanchangTile({
  name,
  value,
  sub,
  display = false,
  size = "md",
}: {
  name: string;
  value: string;
  sub?: string;
  display?: boolean;
  size?: "md" | "sm";
}) {
  const sm = size === "sm";
  return (
    <div className={`flex flex-col gap-0.5 rounded-xl border border-hz-rule bg-white ${sm ? "px-3 py-2.5" : "px-4 py-3"}`}>
      <span className="text-[13px] font-bold text-hz-link">{name}</span>
      <span
        className={`${sm ? "text-[19px]" : "text-[22px]"} leading-[1.3] text-hz-ink ${display ? "font-hz-display" : "font-semibold tabular-nums"}`}
      >
        {value}
      </span>
      {sub && <span className="text-[13px] text-hz-caption">{sub}</span>}
    </div>
  );
}

/** Compact "today" card for category pages: moon, date and the four tiles. Renders nothing without a tithi. */
export async function PanchangCompact({ lang, aside = false, headerLink = false }: { lang: Lang; aside?: boolean; headerLink?: boolean }) {
  await connection();
  const tithi = await getTodayTithi(todayIst(), lang);
  if (!tithi) return null;
  const words = PANCHANG_WORDS[lang];
  return (
    <section
      aria-labelledby="panchang-compact-title"
      className={`${headerLink ? "" : aside ? "mb-[18px]" : "mb-3"} flex flex-col gap-3.5 rounded-[20px] border border-hz-rule bg-hz-band p-4 md:p-5`}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex items-center gap-3">
          <MoonDisc percent={tithi.moon.percent} waxing={tithi.moon.waxing} lang={lang} size={44} />
          <div className="flex flex-col">
            <h2 id="panchang-compact-title" className="m-0 font-hz-text text-xl font-bold leading-snug text-bz-brown">
              {words.title}
            </h2>
            <span className="text-sm text-hz-body">{tithi.dateLine}</span>
          </div>
        </div>
        {headerLink && (
          <Link href={localHref(LINKS.vratKatha, lang)} className="py-2.5 text-[15px] font-semibold text-hz-link underline hover:text-bz-brown">
            {HOME_COPY[lang].upcomingFull}
          </Link>
        )}
      </div>
      <div className={`grid grid-cols-2 gap-2.5 ${aside ? "" : "md:grid-cols-4"}`}>
        <PanchangTile size="sm" name={words.tithi} value={tithi.title} sub={tithi.tithiUntil ? words.until(tithi.tithiUntil) : undefined} display />
        {tithi.nakshatraName && (
          <PanchangTile
            size="sm"
            name={words.nakshatra}
            value={tithi.nakshatraName}
            sub={tithi.nakshatraUntil ? words.until(tithi.nakshatraUntil) : undefined}
            display
          />
        )}
        {tithi.sunrise && <PanchangTile size="sm" name={words.sunrise} value={tithi.sunrise} />}
        {tithi.sunset && <PanchangTile size="sm" name={words.sunset} value={tithi.sunset} />}
      </div>
      {aside && (
        <Link href={localHref(LINKS.vratKatha, lang)} className="pt-2.5 text-[15px] font-semibold text-hz-link hover:underline">
          {HOME_COPY[lang].upcomingFullAside}
        </Link>
      )}
    </section>
  );
}

export async function PanchangBand({ lang, showAllLink = true }: { lang: Lang; showAllLink?: boolean }) {
  // The date is read per request so the band follows the IST calendar day; each day's data is cached.
  await connection();
  const today = todayIst();
  const copy = HOME_COPY[lang];
  const words = PANCHANG_WORDS[lang];
  const [tithi, vrats] = await Promise.all([getTodayTithi(today, lang), safe(getUpcomingVrats(today, 30), [])]);
  // Link a vrat to its katha only when that katha exists on WordPress. A vrat can repeat within 30 days
  // (Ekadashi, Pradosh, ...), so each slug is looked up once.
  const slugs = [...new Set(vrats.map((v) => v.kathaSlug).filter((s): s is string => Boolean(s)))];
  const found = await Promise.all(slugs.map((s) => safe(getVratBySlug(s), null)));
  const kathaBySlug = new Map(slugs.map((s, i) => [s, found[i]]));
  const kathas = vrats.map((v) => (v.kathaSlug ? (kathaBySlug.get(v.kathaSlug) ?? null) : null));

  return (
    <Container>
      <section aria-labelledby="panchang-title" className={`${band} flex flex-wrap gap-8`}>
        <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-4">
          {tithi ? (
            <>
              <div className="flex items-center gap-4">
                <MoonDisc percent={tithi.moon.percent} waxing={tithi.moon.waxing} lang={lang} size={64} />
                <div className="flex flex-col gap-0.5">
                  <h2 id="panchang-title" className="m-0 font-hz-text text-[22px] font-bold text-bz-brown">
                    {words.title}
                  </h2>
                  <span className="text-[15px] text-hz-body">{tithi.dateLine}</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <PanchangTile name={words.tithi} value={tithi.title} sub={tithi.tithiUntil ? words.until(tithi.tithiUntil) : undefined} display />
                {tithi.nakshatraName && (
                  <PanchangTile
                    name={words.nakshatra}
                    value={tithi.nakshatraName}
                    sub={tithi.nakshatraUntil ? words.until(tithi.nakshatraUntil) : undefined}
                    display
                  />
                )}
                {tithi.sunrise && <PanchangTile name={words.sunrise} value={tithi.sunrise} />}
                {tithi.sunset && <PanchangTile name={words.sunset} value={tithi.sunset} />}
              </div>
            </>
          ) : (
            <>
              <h2 id="panchang-title" className="m-0 font-hz-text text-[22px] font-bold text-bz-brown">
                {words.title}
              </h2>
              <p className="text-hz-body">{copy.panchangUnavailable}</p>
            </>
          )}
        </div>
        <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-3">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="m-0 font-hz-text text-[22px] font-bold text-bz-brown">{copy.upcomingTitle}</h2>
            {showAllLink && (
              <Link href={localHref(LINKS.vratKatha, lang)} className={moreLink}>
                {copy.upcomingAll}
              </Link>
            )}
          </div>
          {vrats.length === 0 ? (
            <p className="text-hz-body">{copy.upcomingNone}</p>
          ) : (
            // Every vrat of the next 30 days, all rows shown in full: no inner scroll box, so no row is ever
            // cut off (T-29849: "last row fully visible").
            <ul aria-label={copy.upcomingList(vrats.length)} className="flex flex-col gap-2">
              {vrats.map((v, i) => {
                const katha = kathas[i];
                return (
                  <li key={`${v.dateIso}-${v.name}`}>
                    <a
                      href={katha ? siteHref(katha.link, lang) : localHref(LINKS.vratKatha, lang)}
                      className={`group flex min-h-[52px] items-center gap-4 rounded-xl border border-hz-rule bg-white px-4 ${lift}`}
                    >
                      <time
                        dateTime={v.dateIso}
                        className="w-16 shrink-0 whitespace-nowrap text-[15px] font-bold text-hz-link"
                      >
                        {Number(v.dateIso.slice(8, 10))} {copy.months[Number(v.dateIso.slice(5, 7)) - 1]}
                      </time>
                      <span aria-hidden className="h-6 w-px shrink-0 bg-hz-rule" />
                      <span className="text-[17px] font-semibold text-hz-ink group-hover:text-hz-link">{lang === "en" ? v.nameEn : v.name}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </Container>
  );
}

/* ------------------------------------------------------------------ */
/* 4. श्रेणियाँ tiles                                                  */
/* ------------------------------------------------------------------ */

/** `name` is the key of the tile's name in HOME_COPY[lang].categories.tiles. */
const CATEGORY_TILES: { name: keyof HomeTiles; href: string; categoryId?: number; image?: string }[] = [
  { name: "temples", href: "/hindu-mythology/temples/", categoryId: 12 },
  { name: "stories", href: "/hindu-mythology/stories/", categoryId: 9 },
  { name: "festivals", href: "/culture/festivals/", categoryId: 13 },
  { name: "sacredSites", href: "/heritage/sacred-sites/", categoryId: 16 },
  { name: "gods", href: "/hindu-mythology/gods/", categoryId: 10 },
  { name: "vratKatha", href: LINKS.vratKatha, image: "/images/heroes/vrat-katha.webp" },
];

type HomeTiles = (typeof HOME_COPY)["hi"]["categories"]["tiles"];

export async function CategoryTiles({ lang }: { lang: Lang }) {
  const copy = HOME_COPY[lang].categories;
  // Each tile shows the featured image of the latest post in its category.
  const images = await Promise.all(
    CATEGORY_TILES.map(async (t) => {
      if (t.image) return { src: t.image, alt: "" };
      const [post] = await safe(getPosts([t.categoryId!], 1), []);
      return post?.image ? { src: post.image.src, alt: "" } : null;
    }),
  );
  return (
    <Container className="py-8 md:py-14">
      <section aria-labelledby="categories-title" className="flex flex-col gap-5">
        <SectionHead id="categories-title" title={copy.title} href={localHref(LINKS.explore, lang)} linkLabel={copy.all} />
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORY_TILES.map((t, i) => {
            const img = images[i];
            return (
              <li key={t.href}>
                <Link href={localHref(t.href, lang)} className={`relative block h-[150px] overflow-hidden rounded-2xl bg-hz-band md:h-[200px] ${liftPlain}`}>
                  {img && <Image src={img.src} alt={img.alt} fill sizes="(min-width: 768px) 220px, 50vw" className="object-cover" />}
                  <span aria-hidden className="absolute inset-0 bg-linear-to-t from-[rgba(27,15,6,0.85)] to-transparent to-60%" />
                  <span className="hz-tag absolute bottom-3 left-3 bg-hz-page text-hz-ink">{copy.tiles[t.name]}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </Container>
  );
}

/* ------------------------------------------------------------------ */
/* 5. Web stories                                                      */
/* ------------------------------------------------------------------ */

export async function HomeWebStories({ lang }: { lang: Lang }) {
  const copy = HOME_COPY[lang].stories;
  // All published stories (WordPress caps a page at 100); the rail pages through them with dots.
  const stories = await safe(getWebStories(100), []);
  if (stories.length === 0) return null;
  return (
    <Container className="pb-8 md:pb-14">
      <section aria-labelledby="stories-title" className="flex flex-col gap-5">
        <SectionHead id="stories-title" title={copy.title} href={localHref(LINKS.stories, lang)} linkLabel={copy.all} />
        <StoryCarousel lang={lang}>
          {stories.map((s) => (
            // Same column width as the श्रेणियाँ tiles above (2 / 3 / 6 across, 16px gaps), so the two rows line up
            // and a page of the rail always shows whole cards.
            <li
              key={s.id}
              className="w-[calc((100%-16px)/2)] shrink-0 snap-start py-1 sm:w-[calc((100%-32px)/3)] lg:w-[calc((100%-80px)/6)]"
            >
              <a href={s.link} className={`relative block h-80 w-full overflow-hidden rounded-2xl bg-hz-band ${liftPlain}`}>
                {s.poster && (
                  <Image src={s.poster.url} alt="" fill sizes="(min-width: 1024px) 220px, (min-width: 640px) 33vw, 50vw" className="object-cover" />
                )}
                <span lang={hindiLang(s.title, lang)} className="absolute inset-x-0 bottom-0 bg-linear-to-t from-[rgba(27,15,6,0.92)] to-transparent px-3 pb-3 pt-10 text-[15px] font-semibold leading-[1.35] text-white">
                  {s.title}
                </span>
              </a>
            </li>
          ))}
        </StoryCarousel>
      </section>
    </Container>
  );
}

/* ------------------------------------------------------------------ */
/* 6. संपादक की पसंद                                                   */
/* ------------------------------------------------------------------ */

/** Hand-picked list: edit the entries below to change the picks (their words are in HOME_COPY.picks.items, same order). Links are resolved with siteHref(). */
const EDITORS_PICKS = [
  "https://beyondzasya.com/temples/jawala-ji-temple/",
  "https://beyondzasya.com/temples/churdhar-temple/",
  "https://beyondzasya.com/rituals/himachal-devta/",
  "https://beyondzasya.com/vrat-katha/pradosh-vrat-katha/",
] as const;

export function EditorsPicks({ lang }: { lang: Lang }) {
  const copy = HOME_COPY[lang].picks;
  return (
    <Container>
      <section aria-labelledby="picks-title" className={`${band} flex flex-col gap-5`}>
        <SectionHead id="picks-title" title={copy.title} href={localHref(LINKS.explore, lang)} linkLabel={copy.more} />
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(420px,100%),1fr))] gap-4">
          {EDITORS_PICKS.map((href, i) => (
            <li key={href} className="flex">
              <a
                href={siteHref(href, lang)}
                className={`group flex w-full items-center gap-4 rounded-[14px] border border-hz-rule bg-white px-5 py-4 ${lift}`}
              >
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-bz-saffron text-[22px] font-bold text-hz-ink">
                  {i + 1}
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-lg font-bold leading-[1.4] text-hz-ink group-hover:text-hz-link">{copy.items[i].title}</span>
                  <span className="text-[15px] leading-normal text-hz-body">{copy.items[i].desc}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </Container>
  );
}

/* ------------------------------------------------------------------ */
/* 7. जानें: three pillars                                             */
/* ------------------------------------------------------------------ */

/** The three pillars: where each goes, its WordPress categories and its three sub-categories' links (words: HOME_COPY.pillars). */
const PILLARS = [
  { key: "mythology", href: LINKS.mythology, ids: CATEGORY_IDS.mythology, subs: ["/hindu-mythology/temples/", "/hindu-mythology/stories/", "/hindu-mythology/gods/"] },
  { key: "heritage", href: LINKS.heritage, ids: CATEGORY_IDS.heritage, subs: ["/heritage/sacred-sites/", "/heritage/legends/", "/heritage/books/"] },
  { key: "culture", href: LINKS.culture, ids: CATEGORY_IDS.culture, subs: ["/culture/festivals/", "/culture/symbols/", "/culture/rituals/"] },
] as const;

export async function Pillars({ lang }: { lang: Lang }) {
  const copy = HOME_COPY[lang].pillars;
  // Skip posts already shown in the lead block so the same story never appears twice on the page.
  const top = await getTopStories(lang);
  const shown = new Set([top.lead, ...top.side].filter(Boolean).map((p) => p!.id));
  const found = await Promise.all(
    PILLARS.map((p) => safe(getPosts([...p.ids], 4), []).then((l) => l.find((post) => !shown.has(post.id)))),
  );
  const featured = await cardsFor(found.filter((post): post is Post => Boolean(post)), lang);
  return (
    <Container className="py-8 md:py-14">
      <section aria-labelledby="jaane-title" className="flex flex-col gap-6">
        <h2 id="jaane-title" className={sectionTitle}>
          {copy.title}
        </h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(320px,100%),1fr))] gap-6">
          {PILLARS.map((pillar, i) => {
            const post = featured.find((card) => card.id === found[i]?.id);
            const pillarCopy = copy[pillar.key];
            return (
              <div key={pillar.key} className="flex min-w-0 flex-col gap-3.5 rounded-2xl border border-hz-rule bg-white p-[18px]">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="hz-tag m-0 bg-bz-brown font-hz-text text-hz-page">{pillarCopy.title}</h3>
                  <Link href={localHref(pillar.href, lang)} className={moreLink}>
                    {copy.seeAll}
                  </Link>
                </div>
                {post && (
                  <a href={siteHref(post.link, lang)} lang={hindiLang(post.title, lang)} className="group flex flex-col gap-2.5 active:scale-[0.99] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong">
                    <Thumb post={post} sizes="(min-width: 1024px) 400px, 100vw" className="rounded-xl" lang={lang} />
                    <span className="text-lg font-semibold leading-[1.45] text-hz-ink group-hover:text-hz-link">{post.title}</span>
                  </a>
                )}
                <ul className="flex flex-col gap-2">
                  {pillar.subs.map((href, n) => (
                    <li key={href}>
                      <Link
                        href={localHref(href, lang)}
                        className="group flex flex-col gap-0.5 rounded-[10px] bg-hz-band px-3.5 py-2.5 active:scale-[0.98] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong"
                      >
                        <span className="text-[17px] font-bold text-hz-ink group-hover:text-hz-link">{pillarCopy.subs[n].name}</span>
                        <span className="text-[15px] leading-normal text-hz-body">{pillarCopy.subs[n].desc}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>
    </Container>
  );
}

/* ------------------------------------------------------------------ */
/* 8. Latest news                                                      */
/* ------------------------------------------------------------------ */

export async function HomeNews({ lang }: { lang: Lang }) {
  const copy = HOME_COPY[lang].news;
  const news = await cardsFor(await safe(getPosts([CATEGORY_IDS.news], 4), []), lang);
  if (news.length === 0) return null;
  return (
    <Container>
      <section aria-labelledby="news-title" className={`${band} flex flex-col gap-5`}>
        <SectionHead id="news-title" title={copy.title} href={localHref(LINKS.news, lang)} linkLabel={copy.all} />
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(460px,100%),1fr))] gap-x-10">
          {news.map((p) => (
            <li key={p.id}>
              <a href={siteHref(p.link, lang)} lang={hindiLang(p.title, lang)} className="group flex flex-col gap-1.5 border-t border-hz-rule-strong py-[18px]">
                <span className="text-sm text-hz-caption">{formatDate(p.date, lang)}</span>
                <span className="text-[19px] font-semibold leading-[1.45] text-hz-ink group-hover:text-hz-link">{p.title}</span>
                {p.excerpt && <span className="line-clamp-2 text-[15px] leading-[1.6] text-hz-body">{p.excerpt}</span>}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </Container>
  );
}

/* ------------------------------------------------------------------ */
/* 9. Most read + latest video                                         */
/* ------------------------------------------------------------------ */


const MOST_READ_COUNT = 6;

/** Top posts by Google Analytics views (hand-picked list as fallback), topped up with the latest posts. */
async function getMostRead(): Promise<Post[]> {
  const picked = await getMostReadPosts(MOST_READ_COUNT);
  if (picked.length >= MOST_READ_COUNT) return picked;
  const latest = await safe(getLatestPosts(12), []);
  const seen = new Set(picked.map((p) => p.id));
  return [...picked, ...latest.filter((p) => !seen.has(p.id))].slice(0, MOST_READ_COUNT);
}

export async function MostReadAndVideo({ lang }: { lang: Lang }) {
  const copy = HOME_COPY[lang];
  const [mostRead, videos] = await Promise.all([getMostRead(), safe(getLatestVideos(1), [])]);
  const posts = await cardsFor(mostRead, lang);
  const video = videos[0];
  const videoTitle = video ? stripEmoji(video.title) : "";
  return (
    <Container className="py-8 md:py-14">
      <section aria-label={copy.mostRead.section} className="flex flex-wrap gap-6">
        <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-4 rounded-[20px] border border-hz-rule bg-white p-[18px] md:p-7">
          <SectionHead id="most-read-title" title={copy.mostRead.title} href={localHref(LINKS.explore, lang)} linkLabel={copy.mostRead.more} />
          {posts.length === 0 ? (
            <p className="text-hz-body">{copy.mostRead.none}</p>
          ) : (
            <ol className="m-0 flex list-none flex-col gap-2 p-0">
              {posts.map((p, i) => (
                <li key={p.id}>
                  <a
                    href={siteHref(p.link, lang)}
                    lang={hindiLang(p.title, lang)}
                    className="group flex min-h-[52px] items-center gap-3.5 rounded-xl bg-hz-band px-3.5 py-1.5 active:scale-[0.98] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong"
                  >
                    <span className="w-7 shrink-0 font-hz-display text-2xl text-hz-link">{i + 1}</span>
                    <span className="text-[17px] font-semibold leading-[1.4] text-hz-ink group-hover:text-hz-link">{p.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          )}
        </div>
        <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-4 rounded-[20px] bg-hz-ink p-[18px] md:p-7">
          <SectionHead id="video-title" title={copy.video.title} href={localHref(LINKS.videos, lang)} linkLabel={copy.video.all} tone="dark" />
          {video ? (
            <>
              <Link
                href={localHref(LINKS.videos, lang)}
                aria-label={copy.video.play(videoTitle)}
                className="group relative block aspect-video overflow-hidden rounded-[14px] active:scale-[0.98] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong"
              >
                <Image src={video.thumbnail} alt="" fill sizes="(min-width: 1024px) 580px, 100vw" className="object-cover" />
                <span className="absolute left-1/2 top-1/2 flex size-[68px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-bz-saffron motion-safe:transition-[scale] motion-safe:duration-200 motion-safe:ease-out-strong group-hover:scale-105">
                  <svg aria-hidden width="26" height="26" viewBox="0 0 24 24" fill="#2B1A0E">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </span>
              </Link>
              <span lang={hindiLang(videoTitle, lang)} className="text-[19px] font-semibold leading-[1.45] text-hz-page">{videoTitle}</span>
            </>
          ) : (
            <p className="text-[#F3E7D3]">{copy.video.none}</p>
          )}
        </div>
      </section>
    </Container>
  );
}
