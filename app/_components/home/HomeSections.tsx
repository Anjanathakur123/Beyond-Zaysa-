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
import { getTodayTithi, getUpcomingVrats, todayIst } from "@/lib/smriti";
import { getLatestVideos } from "@/lib/youtube";
import { formatDateHi } from "@/lib/format";
import { getMostReadPosts } from "@/lib/popular";
import { toSitePath } from "@/lib/routes";
import { safe } from "@/lib/safe";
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

/** WordPress category names are English; the design labels them in Hindi. Unknown slugs keep the WP name. */
export const CATEGORY_HI: Record<string, string> = {
  temples: "मंदिर",
  gods: "हिंदू देवी-देवता",
  stories: "कहानियाँ",
  mythology: "माइथोलॉजी",
  heritage: "हैरिटेज",
  "sacred-sites": "पवित्र स्थल",
  legends: "लेजेंड्स",
  books: "पुस्तकें",
  culture: "कल्चर",
  festivals: "त्योहार",
  symbols: "प्रतीक",
  rituals: "रीति-रिवाज",
  news: "न्यूज़",
};
export const categoryLabel = (c: Post["category"]) => (c ? (CATEGORY_HI[c.slug] ?? c.name) : null);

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
function PostFill({ post, sizes, priority = false }: { post: Post; sizes: string; priority?: boolean }) {
  return post.image ? (
    <Image src={post.image.src} alt={post.image.alt} fill sizes={sizes} priority={priority} loading="eager" className="object-cover" />
  ) : (
    <span aria-hidden className="absolute inset-0 flex items-center justify-center bg-hz-band font-hz-display text-4xl text-bz-brown/30">
      ॐ
    </span>
  );
}

function Thumb({ post, sizes, priority = false, className = "" }: { post: Post; sizes: string; priority?: boolean; className?: string }) {
  return (
    <div className={`relative aspect-video overflow-hidden bg-hz-band ${className}`}>
      <PostFill post={post} sizes={sizes} priority={priority} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 1. Trending pill                                                    */
/* ------------------------------------------------------------------ */

export async function TrendingStrip() {
  const [top] = await safe(getPosts([CATEGORY_IDS.news], 1), []);
  if (!top) return null;
  return (
    <Container className="pt-4">
      <div className="flex min-h-12 items-center gap-3 rounded-3xl border border-hz-rule bg-white pl-1.5 pr-2">
        <span className="hz-tag bg-bz-brown text-hz-page">ट्रेंडिंग</span>
        <a href={toSitePath(top.link)} className="min-w-0 truncate py-3 text-[15px] font-semibold text-hz-ink hover:text-hz-link">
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
async function getTopStories() {
  const first = (ids: readonly number[]) => safe(getPosts([...ids], 1), []).then((l) => l[0]);
  const [lead, gods, heritage] = await Promise.all([first([12]), first([10]), first(CATEGORY_IDS.heritage)]);
  return { lead, side: [gods, heritage].filter((p): p is Post => Boolean(p)) };
}

export async function LeadStories() {
  const { lead, side } = await getTopStories();
  if (!lead) {
    return (
      <Container className="pb-6 pt-4 md:pb-10 md:pt-6">
        <p className="text-hz-body">अभी कोई लेख उपलब्ध नहीं।</p>
      </Container>
    );
  }
  return (
    <Container className="pb-6 pt-4 md:pb-10 md:pt-6">
      <section aria-label="मुख्य कहानियाँ" className="flex flex-wrap gap-6">
        <a
          href={toSitePath(lead.link)}
          className={`relative block min-w-0 flex-[2_1_520px] overflow-hidden rounded-2xl bg-hz-ink ${liftPlain}`}
        >
          {/* The card can grow taller than 16:10 to match the side column, so the image fills the whole card. */}
          <div aria-hidden className="aspect-[4/5] md:aspect-[16/10]" />
          <div className="absolute inset-0">
            <PostFill post={lead} priority sizes="(min-width: 1024px) 760px, 100vw" />
          </div>
          <span className="hz-tag absolute left-5 top-5 bg-bz-saffron text-hz-ink">मुख्य लेख</span>
          <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2.5 bg-linear-to-t from-[rgba(27,15,6,0.95)] from-45% via-[rgba(27,15,6,0.6)] via-75% to-transparent px-[18px] pb-[18px] pt-28 md:px-8 md:pb-8">
            {lead.category && <span className="text-[13px] font-bold tracking-[0.06em] text-[#FBD47A]">{categoryLabel(lead.category)}</span>}
            <h1 className="m-0 text-balance font-hz-display text-[26px] font-normal leading-[1.25] text-hz-page md:text-[40px]">{lead.title}</h1>
            {lead.excerpt && (
              <p className="m-0 line-clamp-3 hidden max-w-[600px] text-[17px] leading-[1.6] text-[#F3E7D3] md:block">{lead.excerpt}</p>
            )}
            <span className="text-sm text-[#F3E7D3]">{formatDateHi(lead.date)}</span>
          </div>
        </a>
        {side.length > 0 && (
          <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-6">
            {side.map((p) => (
              <a
                key={p.id}
                href={toSitePath(p.link)}
                className={`group flex flex-1 flex-col overflow-hidden rounded-2xl border border-hz-rule bg-white ${lift}`}
              >
                <div className="relative aspect-[2/1] min-h-24 shrink bg-hz-band">
                  <PostFill post={p} sizes="(min-width: 1024px) 380px, 100vw" />
                  {p.category && (
                    <span className="hz-tag absolute left-3.5 top-3.5 bg-hz-page text-bz-brown">
                      {categoryLabel(p.category)}
                    </span>
                  )}
                </div>
                <div className="flex shrink-0 flex-col gap-1.5 px-[18px] pb-[18px] pt-4">
                  <h2 className="m-0 line-clamp-3 font-hz-text text-xl font-semibold leading-[1.4] text-hz-ink group-hover:text-hz-link">{p.title}</h2>
                  <span className="text-sm text-hz-caption">{formatDateHi(p.date)}</span>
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
function MoonDisc({ percent, waxing, size = 96 }: { percent: number; waxing: boolean; size?: number }) {
  const lit = Math.min(1, Math.max(0, percent / 100));
  const rx = Math.abs(1 - 2 * lit) * 44;
  const outer = waxing ? 1 : 0;
  const inner = lit > 0.5 ? outer : 1 - outer;
  return (
    <svg role="img" aria-label={`चंद्र कला ${Math.round(percent)}%`} width={size} height={size} viewBox="0 0 96 96" className="shrink-0">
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
export async function PanchangCompact({ aside = false, headerLink = false }: { aside?: boolean; headerLink?: boolean } = {}) {
  await connection();
  const tithi = await getTodayTithi(todayIst());
  if (!tithi) return null;
  return (
    <section
      aria-labelledby="panchang-compact-title"
      className={`${headerLink ? "" : aside ? "mb-[18px]" : "mb-3"} flex flex-col gap-3.5 rounded-[20px] border border-hz-rule bg-hz-band p-4 md:p-5`}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex items-center gap-3">
          <MoonDisc percent={tithi.moon.percent} waxing={tithi.moon.waxing} size={44} />
          <div className="flex flex-col">
            <h2 id="panchang-compact-title" className="m-0 font-hz-text text-xl font-bold leading-snug text-bz-brown">
              आज का पंचांग
            </h2>
            <span className="text-sm text-hz-body">{tithi.dateLine}</span>
          </div>
        </div>
        {headerLink && (
          <Link href={LINKS.vratKatha} className="py-2.5 text-[15px] font-semibold text-hz-link underline hover:text-bz-brown">
            आगामी व्रत कथाएँ
          </Link>
        )}
      </div>
      <div className={`grid grid-cols-2 gap-2.5 ${aside ? "" : "md:grid-cols-4"}`}>
        <PanchangTile size="sm" name="तिथि" value={tithi.title} sub={tithi.tithiUntil ? `${tithi.tithiUntil} तक` : undefined} display />
        {tithi.nakshatraName && (
          <PanchangTile
            size="sm"
            name="नक्षत्र"
            value={tithi.nakshatraName}
            sub={tithi.nakshatraUntil ? `${tithi.nakshatraUntil} तक` : undefined}
            display
          />
        )}
        {tithi.sunrise && <PanchangTile size="sm" name="सूर्योदय" value={tithi.sunrise} />}
        {tithi.sunset && <PanchangTile size="sm" name="सूर्यास्त" value={tithi.sunset} />}
      </div>
      {aside && (
        <Link href={LINKS.vratKatha} className="pt-2.5 text-[15px] font-semibold text-hz-link hover:underline">
          आगामी व्रत कथाएँ देखें
        </Link>
      )}
    </section>
  );
}

const MONTHS_HI = ["जन", "फ़र", "मार्च", "अप्रै", "मई", "जून", "जुला", "अग", "सितं", "अक्टू", "नवं", "दिसं"];
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * Short month for a YYYY-MM-DD date. Google Translate expands "दिसं" to the full "December", so the English
 * view gets its own 3-letter label: marked translate="no" and shown only once Google adds `translated-ltr`
 * to <html>, while the Hindi label hides then.
 */
function ShortMonth({ iso }: { iso: string }) {
  const m = Number(iso.slice(5, 7)) - 1;
  return (
    <span>
      <span className="[.translated-ltr_&]:hidden">{MONTHS_HI[m]}</span>
      <span translate="no" className="notranslate hidden [.translated-ltr_&]:inline">
        {MONTHS_EN[m]}
      </span>
    </span>
  );
}

export async function PanchangBand({ showAllLink = true }: { showAllLink?: boolean } = {}) {
  // The date is read per request so the band follows the IST calendar day; each day's data is cached.
  await connection();
  const today = todayIst();
  const [tithi, vrats] = await Promise.all([getTodayTithi(today), safe(getUpcomingVrats(today, 30), [])]);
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
                <MoonDisc percent={tithi.moon.percent} waxing={tithi.moon.waxing} size={64} />
                <div className="flex flex-col gap-0.5">
                  <h2 id="panchang-title" className="m-0 font-hz-text text-[22px] font-bold text-bz-brown">
                    आज का पंचांग
                  </h2>
                  <span className="text-[15px] text-hz-body">{tithi.dateLine}</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <PanchangTile name="तिथि" value={tithi.title} sub={tithi.tithiUntil ? `${tithi.tithiUntil} तक` : undefined} display />
                {tithi.nakshatraName && (
                  <PanchangTile
                    name="नक्षत्र"
                    value={tithi.nakshatraName}
                    sub={tithi.nakshatraUntil ? `${tithi.nakshatraUntil} तक` : undefined}
                    display
                  />
                )}
                {tithi.sunrise && <PanchangTile name="सूर्योदय" value={tithi.sunrise} />}
                {tithi.sunset && <PanchangTile name="सूर्यास्त" value={tithi.sunset} />}
              </div>
            </>
          ) : (
            <>
              <h2 id="panchang-title" className="m-0 font-hz-text text-[22px] font-bold text-bz-brown">
                आज का पंचांग
              </h2>
              <p className="text-hz-body">आज की तिथि अभी उपलब्ध नहीं।</p>
            </>
          )}
        </div>
        <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-3">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="m-0 font-hz-text text-[22px] font-bold text-bz-brown">आगामी 30 दिनों की व्रत कथाएँ</h2>
            {showAllLink && (
              <Link href={LINKS.vratKatha} className={moreLink}>
                सभी व्रत कथाएँ
              </Link>
            )}
          </div>
          {vrats.length === 0 ? (
            <p className="text-hz-body">अगले 30 दिनों की व्रत सूची अभी उपलब्ध नहीं।</p>
          ) : (
            // Every vrat of the next 30 days, in a box capped at ~4.5 rows so the next row peeks out and
            // signals the scroll. The inner padding (offset by the negative margin) leaves room for the
            // cards' hover lift and shadow, which the scroll box would otherwise clip.
            <ul
              aria-label={`अगले 30 दिनों के ${vrats.length} व्रत`}
              className="bz-scroll-thin -mx-1 flex max-h-[17.5rem] flex-col gap-2 overflow-y-auto overscroll-y-contain px-1 pb-3 pt-1"
            >
              {vrats.map((v, i) => {
                const katha = kathas[i];
                return (
                  <li key={`${v.dateIso}-${v.name}`}>
                    <a
                      href={katha ? toSitePath(katha.link) : LINKS.vratKatha}
                      className={`group flex min-h-[52px] items-center gap-4 rounded-xl border border-hz-rule bg-white px-4 ${lift}`}
                    >
                      <time
                        dateTime={v.dateIso}
                        className="w-16 shrink-0 whitespace-nowrap text-[15px] font-bold text-hz-link"
                      >
                        {Number(v.dateIso.slice(8, 10))} <ShortMonth iso={v.dateIso} />
                      </time>
                      <span aria-hidden className="h-6 w-px shrink-0 bg-hz-rule" />
                      <span className="text-[17px] font-semibold text-hz-ink group-hover:text-hz-link">{v.name}</span>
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

const CATEGORY_TILES: { name: string; href: string; categoryId?: number; image?: string }[] = [
  { name: "मंदिर", href: "/hindu-mythology/temples/", categoryId: 12 },
  { name: "कहानियाँ", href: "/hindu-mythology/stories/", categoryId: 9 },
  { name: "त्योहार", href: "/culture/festivals/", categoryId: 13 },
  { name: "पवित्र स्थल", href: "/heritage/sacred-sites/", categoryId: 16 },
  { name: "देवी-देवता", href: "/hindu-mythology/gods/", categoryId: 10 },
  { name: "व्रत कथा", href: LINKS.vratKatha, image: "/images/heroes/vrat-katha.webp" },
];

export async function CategoryTiles() {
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
        <SectionHead id="categories-title" title="श्रेणियाँ" href={LINKS.explore} linkLabel="सभी श्रेणियाँ" />
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORY_TILES.map((t, i) => {
            const img = images[i];
            return (
              <li key={t.href}>
                <Link href={t.href} className={`relative block h-[150px] overflow-hidden rounded-2xl bg-hz-band md:h-[200px] ${liftPlain}`}>
                  {img && <Image src={img.src} alt={img.alt} fill sizes="(min-width: 768px) 220px, 50vw" className="object-cover" />}
                  <span aria-hidden className="absolute inset-0 bg-linear-to-t from-[rgba(27,15,6,0.85)] to-transparent to-60%" />
                  <span className="hz-tag absolute bottom-3 left-3 bg-hz-page text-hz-ink">{t.name}</span>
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

export async function HomeWebStories() {
  // All published stories (WordPress caps a page at 100); the rail pages through them with dots.
  const stories = await safe(getWebStories(100), []);
  if (stories.length === 0) return null;
  return (
    <Container className="pb-8 md:pb-14">
      <section aria-labelledby="stories-title" className="flex flex-col gap-5">
        <SectionHead id="stories-title" title="वेब स्टोरी" href={LINKS.stories} linkLabel="सभी स्टोरी" />
        <StoryCarousel label="वेब स्टोरी">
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
                <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-[rgba(27,15,6,0.92)] to-transparent px-3 pb-3 pt-10 text-[15px] font-semibold leading-[1.35] text-white">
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

/** Hand-picked list: edit the entries below to change the picks. Links are resolved with toSitePath(). */
const EDITORS_PICKS = [
  {
    title: "Jawala Ji Temple: सम्पूर्ण यात्रा गाइड",
    desc: "नौ ज्योतियों की कथा, दर्शन का समय और पहुँचने का रास्ता।",
    href: "https://beyondzasya.com/temples/jawala-ji-temple/",
  },
  {
    title: "Churdhar Temple और Nohradhar Trek",
    desc: "इतिहास, Shirgul Maharaj की कथा और ट्रेक की पूरी जानकारी।",
    href: "https://beyondzasya.com/temples/churdhar-temple/",
  },
  {
    title: "हिमाचल देवता और पालकी",
    desc: "देव परंपरा, पालकी की अलौकिक ऊर्जा और मान्यताएँ।",
    href: "https://beyondzasya.com/rituals/himachal-devta/",
  },
  {
    title: "प्रदोष व्रत कथा: सातों वार",
    desc: "हर वार की कथा, पूजा विधि और सुनने का विकल्प।",
    href: "https://beyondzasya.com/vrat-katha/pradosh-vrat-katha/",
  },
] as const;

export function EditorsPicks() {
  return (
    <Container>
      <section aria-labelledby="picks-title" className={`${band} flex flex-col gap-5`}>
        <SectionHead id="picks-title" title="संपादक की पसंद" href={LINKS.explore} linkLabel="और पढ़ें" />
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(420px,100%),1fr))] gap-4">
          {EDITORS_PICKS.map((p, i) => (
            <li key={p.href} className="flex">
              <a
                href={toSitePath(p.href)}
                className={`group flex w-full items-center gap-4 rounded-[14px] border border-hz-rule bg-white px-5 py-4 ${lift}`}
              >
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-bz-saffron text-[22px] font-bold text-hz-ink">
                  {i + 1}
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-lg font-bold leading-[1.4] text-hz-ink group-hover:text-hz-link">{p.title}</span>
                  <span className="text-[15px] leading-normal text-hz-body">{p.desc}</span>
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

const PILLARS = [
  {
    title: "माइथोलॉजी",
    href: LINKS.mythology,
    ids: CATEGORY_IDS.mythology,
    subs: [
      { name: "मंदिर", desc: "हिमाचल और देश भर के मंदिरों का इतिहास और यात्रा गाइड", href: "/hindu-mythology/temples/" },
      { name: "कहानियाँ", desc: "कहानियाँ जो मंदिरों की उत्पत्ति और माइथोलॉजी बताती हैं", href: "/hindu-mythology/stories/" },
      { name: "हिंदू देवी-देवता", desc: "देवता, उनके रूप और उनसे जुड़ी मान्यताएँ", href: "/hindu-mythology/gods/" },
    ],
  },
  {
    title: "हैरिटेज",
    href: LINKS.heritage,
    ids: CATEGORY_IDS.heritage,
    subs: [
      { name: "पवित्र स्थल", desc: "तीर्थ, पर्वत और वे स्थान जिन्हें पवित्र माना जाता है", href: "/heritage/sacred-sites/" },
      { name: "लेजेंड्स", desc: "पौराणिक महानायक और आध्यात्मिक विभूतियाँ", href: "/heritage/legends/" },
      { name: "पुस्तकें", desc: "हिंदू पौराणिक कथाओं और सनातन धर्म के ग्रंथ", href: "/heritage/books/" },
    ],
  },
  {
    title: "कल्चर",
    href: LINKS.culture,
    ids: CATEGORY_IDS.culture,
    subs: [
      { name: "त्योहार", desc: "त्योहार, उनकी परंपराएँ और उनके पीछे की कथा", href: "/culture/festivals/" },
      { name: "प्रतीक", desc: "प्रतीक, उनका आध्यात्मिक रहस्य और शक्ति", href: "/culture/symbols/" },
      { name: "रीति-रिवाज", desc: "जन्म से मृत्यु तक के रीति-रिवाज", href: "/culture/rituals/" },
    ],
  },
] as const;

export async function Pillars() {
  // Skip posts already shown in the lead block so the same story never appears twice on the page.
  const top = await getTopStories();
  const shown = new Set([top.lead, ...top.side].filter(Boolean).map((p) => p!.id));
  const featured = await Promise.all(
    PILLARS.map((p) => safe(getPosts([...p.ids], 4), []).then((l) => l.find((post) => !shown.has(post.id)))),
  );
  return (
    <Container className="py-8 md:py-14">
      <section aria-labelledby="jaane-title" className="flex flex-col gap-6">
        <h2 id="jaane-title" className={sectionTitle}>
          जानें
        </h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(320px,100%),1fr))] gap-6">
          {PILLARS.map((pillar, i) => {
            const post = featured[i];
            return (
              <div key={pillar.title} className="flex min-w-0 flex-col gap-3.5 rounded-2xl border border-hz-rule bg-white p-[18px]">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="hz-tag m-0 bg-bz-brown font-hz-text text-hz-page">{pillar.title}</h3>
                  <Link href={pillar.href} className={moreLink}>
                    सभी देखें
                  </Link>
                </div>
                {post && (
                  <a href={toSitePath(post.link)} className="group flex flex-col gap-2.5 active:scale-[0.99] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong">
                    <Thumb post={post} sizes="(min-width: 1024px) 400px, 100vw" className="rounded-xl" />
                    <span className="text-lg font-semibold leading-[1.45] text-hz-ink group-hover:text-hz-link">{post.title}</span>
                  </a>
                )}
                <ul className="flex flex-col gap-2">
                  {pillar.subs.map((s) => (
                    <li key={s.href}>
                      <Link
                        href={s.href}
                        className="group flex flex-col gap-0.5 rounded-[10px] bg-hz-band px-3.5 py-2.5 active:scale-[0.98] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong"
                      >
                        <span className="text-[17px] font-bold text-hz-ink group-hover:text-hz-link">{s.name}</span>
                        <span className="text-[15px] leading-normal text-hz-body">{s.desc}</span>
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

export async function HomeNews() {
  const news = await safe(getPosts([CATEGORY_IDS.news], 4), []);
  if (news.length === 0) return null;
  return (
    <Container>
      <section aria-labelledby="news-title" className={`${band} flex flex-col gap-5`}>
        <SectionHead id="news-title" title="लेटेस्ट न्यूज़" href={LINKS.news} linkLabel="सभी खबरें" />
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(460px,100%),1fr))] gap-x-10">
          {news.map((p) => (
            <li key={p.id}>
              <a href={toSitePath(p.link)} className="group flex flex-col gap-1.5 border-t border-hz-rule-strong py-[18px]">
                <span className="text-sm text-hz-caption">{formatDateHi(p.date)}</span>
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

export async function MostReadAndVideo() {
  const [posts, videos] = await Promise.all([getMostRead(), safe(getLatestVideos(1), [])]);
  const video = videos[0];
  return (
    <Container className="py-8 md:py-14">
      <section aria-label="सबसे ज़्यादा पढ़ा गया और लेटेस्ट वीडियो" className="flex flex-wrap gap-6">
        <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-4 rounded-[20px] border border-hz-rule bg-white p-[18px] md:p-7">
          <SectionHead id="most-read-title" title="सबसे ज़्यादा पढ़ा गया" href={LINKS.explore} linkLabel="और देखें" />
          {posts.length === 0 ? (
            <p className="text-hz-body">अभी कोई लेख उपलब्ध नहीं।</p>
          ) : (
            <ol className="m-0 flex list-none flex-col gap-2 p-0">
              {posts.map((p, i) => (
                <li key={p.id}>
                  <a
                    href={toSitePath(p.link)}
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
          <SectionHead id="video-title" title="लेटेस्ट वीडियो" href={LINKS.videos} linkLabel="सभी वीडियो" tone="dark" />
          {video ? (
            <>
              <Link
                href={LINKS.videos}
                aria-label={`वीडियो चलाएँ: ${stripEmoji(video.title)}`}
                className="group relative block aspect-video overflow-hidden rounded-[14px] active:scale-[0.98] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong"
              >
                <Image src={video.thumbnail} alt="" fill sizes="(min-width: 1024px) 580px, 100vw" className="object-cover" />
                <span className="absolute left-1/2 top-1/2 flex size-[68px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-bz-saffron motion-safe:transition-[scale] motion-safe:duration-200 motion-safe:ease-out-strong group-hover:scale-105">
                  <svg aria-hidden width="26" height="26" viewBox="0 0 24 24" fill="#2B1A0E">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </span>
              </Link>
              <span className="text-[19px] font-semibold leading-[1.45] text-hz-page">{stripEmoji(video.title)}</span>
            </>
          ) : (
            <p className="text-[#F3E7D3]">अभी कोई वीडियो उपलब्ध नहीं।</p>
          )}
        </div>
      </section>
    </Container>
  );
}
