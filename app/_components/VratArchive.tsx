import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import type { Post } from "@/lib/wordpress";
import { ARTICLE_COPY } from "@/lib/article-copy";
import { safeResult } from "@/lib/safe";
import { sanitizeWpHtml } from "@/lib/sanitize";
import { EMPTY_COPY, HUB } from "@/lib/state-copy";
import { siteHref } from "@/lib/routes";
import type { VratRoute } from "@/lib/routes";
import { todayIst } from "@/lib/smriti";
import { cleanVratTitle, getVratCategoryPosts } from "@/lib/vrat";
import { VRAT_COPY, VRAT_PAGE_COPY, VRAT_TAB_ORDER, VRAT_WEEKDAY_COPY, weekdayIndex } from "@/lib/vrat-copy";
import { hindiLang } from "@/lib/text-lang";
import { ChevronRight } from "./icons";
import { Container } from "./SectionHeading";
import { ScrollFade } from "./ScrollFade";
import { Newsletter } from "./Newsletter";
import { PanchangCompact } from "./home/HomeSections";
import { StateEmpty, StateError } from "./StateViews";
import { VratListSkeleton } from "./Skeletons";
import { getLang } from "@/lib/lang";
import { localHref, type Lang } from "@/lib/english-path";
import { cardsFor } from "@/lib/english-cards";

const display = "font-hz-display font-normal";

/** 0 = Sunday for the IST calendar date (YYYY-MM-DD). */
function istWeekday(dateIso: string): number {
  return new Date(`${dateIso}T00:00:00Z`).getUTCDay();
}

/** `post` is in the page language; `day` is read from the Hindi title. */
type Row = { post: Post; day: number; order: number };

async function VratList({ route }: { route: VratRoute }) {
  const lang = await getLang();
  const copy = VRAT_PAGE_COPY[lang].archive;
  const weekly = route.path === "weekly-vrat-katha";
  // Read per request so the "आज" highlight follows the IST day.
  let today = -1;
  if (weekly) {
    await connection();
    today = istWeekday(todayIst());
  }
  const res = await safeResult(getVratCategoryPosts(route));
  if (!res.ok || !res.data) {
    // Request-time only: keeps a failed fetch out of the prerendered static shell (it would otherwise be baked in as "error").
    if (!weekly) await connection();
    return <StateError lang={lang} />;
  }
  const result = res.data;
  if (result.posts.length === 0) return <StateEmpty lang={lang} message={EMPTY_COPY[lang].vrat} hub={HUB[lang].vratKatha} />;

  const shown = await cardsFor(result.posts, lang);
  let rows: Row[] = shown.map((post, i) => ({ post, day: weekly ? weekdayIndex(result.posts[i].title) : -1, order: i + 1 }));
  if (weekly) rows = [...rows].sort((a, b) => (a.day < 0 ? 7 : a.day) - (b.day < 0 ? 7 : b.day));

  return (
    <>
      <div className="flex items-baseline justify-between gap-4">
        <h2 className={`m-0 ${display} text-2xl leading-[1.3] text-bz-brown md:text-[30px]`}>{VRAT_COPY[lang][route.path].section}</h2>
        <span className="whitespace-nowrap text-sm text-hz-caption">{VRAT_PAGE_COPY[lang].hub.kathaCount(rows.length)}</span>
      </div>
      <div className="flex flex-col overflow-hidden rounded-2xl border border-hz-rule bg-white">
        {rows.map(({ post, day, order }, i) => {
          const isToday = weekly && day >= 0 && day === today;
          const title = cleanVratTitle(post.title);
          const sub = weekly ? (day >= 0 ? VRAT_WEEKDAY_COPY[lang][day].deity : "") : post.excerpt;
          return (
            <a
              key={post.id}
              href={siteHref(post.link, lang)}
              className={`group flex min-h-[72px] items-center gap-4 px-3.5 py-4 hover:bg-hz-band active:scale-[0.99] motion-safe:transition-[background-color,scale] motion-safe:duration-150 motion-safe:ease-out-strong md:px-6 ${i > 0 ? "border-t border-hz-rule" : ""} ${isToday ? "bg-hz-band" : ""}`}
            >
              <span className={`flex ${weekly ? "flex-[0_0_84px] md:flex-[0_0_130px]" : "flex-[0_0_40px] md:flex-[0_0_56px]"}`}>
                {weekly ? (
                  <span className={`${display} text-[22px] leading-snug text-bz-brown`}>{day >= 0 ? VRAT_WEEKDAY_COPY[lang][day].day : ""}</span>
                ) : (
                  <span className={`${display} text-[22px] leading-snug text-hz-link`}>{order}</span>
                )}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="flex flex-wrap items-center gap-2">
                  <span lang={hindiLang(title, lang)} className={`text-lg leading-[1.4] text-hz-ink group-hover:text-hz-link ${isToday ? "font-bold" : "font-semibold"}`}>{title}</span>
                  {isToday && <span className="hz-tag bg-bz-saffron text-hz-ink">{copy.today}</span>}
                </span>
                {sub && <span lang={weekly ? undefined : hindiLang(sub, lang)} className={`text-[15px] text-hz-body ${weekly ? "" : "line-clamp-1"}`}>{sub}</span>}
              </span>
              <span
                aria-hidden
                className={`flex size-11 shrink-0 items-center justify-center rounded-full text-bz-brown ${isToday ? "bg-bz-saffron" : "bg-hz-band"}`}
              >
                <ChevronRight className="motion-safe:transition-transform motion-safe:duration-150 motion-safe:ease-out-strong group-hover:translate-x-0.5" />
              </span>
            </a>
          );
        })}
      </div>
    </>
  );
}

/** Vrat katha category page (weekly, masik, ...): dark header, sibling tabs, compact panchang and the category's katha list. */
export function VratArchive({
  route,
  lang,
}: {
  route: VratRoute;
  lang: Lang;
  /** Accepted for the route file; this page lists every item, so ?page is ignored. */
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const names = VRAT_COPY[lang][route.path];
  const hub = VRAT_PAGE_COPY[lang].hub;
  return (
    <main id="main" className="flex-1 bg-hz-page font-hz-text text-hz-ink">
      <section className="bg-bz-brown text-hz-page">
        <Container className="flex flex-wrap items-end justify-between gap-6 py-7 md:py-12">
          <div className="flex min-w-0 flex-[2_1_420px] flex-col gap-2.5">
            <nav aria-label={ARTICLE_COPY[lang].breadcrumb} className="flex flex-wrap gap-2 text-sm text-[#E7D6B8]">
              <Link href={localHref("/", lang)} className="hover:underline">
                {ARTICLE_COPY[lang].home}
              </Link>
              <span aria-hidden>/</span>
              <Link href={localHref("/vrat-katha/", lang)} className="hover:underline">
                {hub.name}
              </Link>
              <span aria-hidden>/</span>
              <span>{names.tab}</span>
            </nav>
            <h1 className="m-0 font-hz-display text-[32px] font-normal leading-[1.2] text-white md:text-[48px]">{names.heading}</h1>
            <p className="m-0 max-w-[720px] text-lg leading-[1.65] text-[#F3E7D3]">{names.intro}</p>
          </div>
        </Container>
      </section>

      <nav aria-label={VRAT_PAGE_COPY[lang].archive.tabs} className="border-b border-hz-rule bg-hz-band">
        <ScrollFade>
        <Container className="bz-hide-scrollbar flex gap-6 overflow-x-auto whitespace-nowrap">
          {VRAT_TAB_ORDER.map((path) => {
            const active = path === route.path;
            return (
              <Link
                key={path}
                href={localHref(`/${path}/`, lang)}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 shrink-0 items-center border-b-[3px] px-0.5 py-3.5 text-base ${
                  active ? "border-bz-saffron font-bold text-bz-brown" : "border-transparent font-semibold text-hz-body hover:text-bz-brown"
                }`}
              >
                {VRAT_COPY[lang][path].tab}
              </Link>
            );
          })}
        </Container>
        </ScrollFade>
      </nav>

      <Container className="flex flex-col gap-5 pb-8 pt-7 md:pb-12 md:pt-12">
          <PanchangCompact lang={lang} />
          <Suspense fallback={<VratListSkeleton lang={lang} />}>
            <VratList route={route} />
          </Suspense>
          {/* SEO copy, kept in the page but below the list so the top shows a single line. */}
          <section aria-label={VRAT_PAGE_COPY[lang].archive.about(names.heading)} className="rounded-2xl border border-hz-rule bg-hz-band p-5 md:p-8">
            <p className="m-0 max-w-[820px] text-base leading-[1.75] text-hz-body" dangerouslySetInnerHTML={{ __html: sanitizeWpHtml(names.desc) }} />
          </section>
      </Container>
      <Newsletter />
    </main>
  );
}
