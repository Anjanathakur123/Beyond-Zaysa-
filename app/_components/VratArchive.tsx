import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { stripTags } from "@/lib/wordpress";
import type { Post } from "@/lib/wordpress";
import { safeResult } from "@/lib/safe";
import { sanitizeWpHtml } from "@/lib/sanitize";
import { EMPTY_COPY, HUB } from "@/lib/state-copy";
import { toSitePath } from "@/lib/routes";
import type { VratRoute } from "@/lib/routes";
import { todayIst } from "@/lib/smriti";
import { cleanVratTitle, getVratCategoryPosts, VRAT_TAB_ORDER, VRAT_WEEKDAYS } from "@/lib/vrat";
import { ChevronRight } from "./icons";
import { Container } from "./SectionHeading";
import { ScrollFade } from "./ScrollFade";
import { Newsletter } from "./Newsletter";
import { PanchangCompact } from "./home/HomeSections";
import { StateEmpty, StateError } from "./StateViews";
import { VratListSkeleton } from "./Skeletons";

const display = "font-hz-display font-normal";

/** One-line hero intro per category. The long SEO copy (route.desc) stays on the page, below the list. */
const SHORT_INTRO: Record<string, string> = {
  "weekly-vrat-katha": "सप्ताह के सातों दिनों की व्रत कथा और पूजा विधि।",
  "masik-vrat-katha": "हर माह के प्रमुख व्रतों की कथा, महत्व और पूजा विधि।",
  "amavasya-vrat-katha": "अमावस्या व्रत की कथा, पितृ तर्पण और पूजा विधि।",
  "special-festivals-vrat-katha": "विशेष पर्वों और त्योहारों के व्रत की कथाएँ।",
  "navratri-vrat-katha": "माँ दुर्गा के नौ स्वरूपों की दैनिक कथाएँ।",
  "special-sadhana-vrat-katha": "साधना, तप और भक्ति से जुड़ी व्रत कथाएँ।",
};

/** Index (0 = Sunday) of the weekday named in a title, or -1. */
function weekdayOf(title: string): number {
  return VRAT_WEEKDAYS.findIndex((w) => w.match.some((m) => title.includes(m)));
}

/** 0 = Sunday for the IST calendar date (YYYY-MM-DD). */
function istWeekday(dateIso: string): number {
  return new Date(`${dateIso}T00:00:00Z`).getUTCDay();
}

type Row = { post: Post; day: number; order: number };

async function VratList({ route }: { route: VratRoute }) {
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
    return <StateError />;
  }
  const result = res.data;
  if (result.posts.length === 0) return <StateEmpty message={EMPTY_COPY.vrat} hub={HUB.vratKatha} />;

  let rows: Row[] = result.posts.map((post, i) => ({ post, day: weekly ? weekdayOf(post.title) : -1, order: i + 1 }));
  if (weekly) rows = [...rows].sort((a, b) => (a.day < 0 ? 7 : a.day) - (b.day < 0 ? 7 : b.day));

  return (
    <>
      <div className="flex items-baseline justify-between gap-4">
        <h2 className={`m-0 ${display} text-2xl leading-[1.3] text-bz-brown md:text-[30px]`}>{route.section}</h2>
        <span className="whitespace-nowrap text-sm text-hz-caption">{rows.length} कथाएँ</span>
      </div>
      <div className="flex flex-col overflow-hidden rounded-2xl border border-hz-rule bg-white">
        {rows.map(({ post, day, order }, i) => {
          const isToday = weekly && day >= 0 && day === today;
          const title = cleanVratTitle(post.title);
          const sub = weekly ? (day >= 0 ? VRAT_WEEKDAYS[day].deity : "") : post.excerpt;
          return (
            <a
              key={post.id}
              href={toSitePath(post.link)}
              className={`group flex min-h-[72px] items-center gap-4 px-3.5 py-4 hover:bg-hz-band active:scale-[0.99] motion-safe:transition-[background-color,scale] motion-safe:duration-150 motion-safe:ease-out-strong md:px-6 ${i > 0 ? "border-t border-hz-rule" : ""} ${isToday ? "bg-hz-band" : ""}`}
            >
              <span className={`flex ${weekly ? "flex-[0_0_84px] md:flex-[0_0_130px]" : "flex-[0_0_40px] md:flex-[0_0_56px]"}`}>
                {weekly ? (
                  <span className={`${display} text-[22px] leading-snug text-bz-brown`}>{day >= 0 ? VRAT_WEEKDAYS[day].day : ""}</span>
                ) : (
                  <span className={`${display} text-[22px] leading-snug text-hz-link`}>{order}</span>
                )}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="flex flex-wrap items-center gap-2">
                  <span className={`text-lg leading-[1.4] text-hz-ink group-hover:text-hz-link ${isToday ? "font-bold" : "font-semibold"}`}>{title}</span>
                  {isToday && <span className="hz-tag bg-bz-saffron text-hz-ink">आज</span>}
                </span>
                {sub && <span className={`text-[15px] text-hz-body ${weekly ? "" : "line-clamp-1"}`}>{sub}</span>}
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
}: {
  route: VratRoute;
  /** Accepted for the route file; this page lists every item, so ?page is ignored. */
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const shortLabel = VRAT_TAB_ORDER.find(([p]) => p === route.path)?.[1] ?? route.heading;
  return (
    <main id="main" className="flex-1 bg-hz-page font-hz-text text-hz-ink">
      <section className="bg-bz-brown text-hz-page">
        <Container className="flex flex-wrap items-end justify-between gap-6 py-7 md:py-12">
          <div className="flex min-w-0 flex-[2_1_420px] flex-col gap-2.5">
            <nav aria-label="ब्रेडक्रम्ब" className="flex flex-wrap gap-2 text-sm text-[#E7D6B8]">
              <Link href="/" className="hover:underline">
                होम
              </Link>
              <span aria-hidden>/</span>
              <Link href="/vrat-katha/" className="hover:underline">
                व्रत कथा
              </Link>
              <span aria-hidden>/</span>
              <span>{shortLabel}</span>
            </nav>
            <h1 className="m-0 font-hz-display text-[32px] font-normal leading-[1.2] text-white md:text-[48px]">{route.heading}</h1>
            <p className="m-0 max-w-[720px] text-lg leading-[1.65] text-[#F3E7D3]">{SHORT_INTRO[route.path] ?? stripTags(route.desc).split("।")[0] + "।"}</p>
          </div>
        </Container>
      </section>

      <nav aria-label="व्रत कथा के प्रकार" className="border-b border-hz-rule bg-hz-band">
        <ScrollFade>
        <Container className="bz-hide-scrollbar flex gap-6 overflow-x-auto whitespace-nowrap">
          {VRAT_TAB_ORDER.map(([path, label]) => {
            const active = path === route.path;
            return (
              <Link
                key={path}
                href={`/${path}/`}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 shrink-0 items-center border-b-[3px] px-0.5 py-3.5 text-base ${
                  active ? "border-bz-saffron font-bold text-bz-brown" : "border-transparent font-semibold text-hz-body hover:text-bz-brown"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </Container>
        </ScrollFade>
      </nav>

      <Container className="flex flex-col gap-5 pb-8 pt-7 md:pb-12 md:pt-12">
          <PanchangCompact />
          <Suspense fallback={<VratListSkeleton />}>
            <VratList route={route} />
          </Suspense>
          {/* SEO copy, kept in the page but below the list so the top shows a single line. */}
          <section aria-label={`${route.heading} के बारे में`} className="rounded-2xl border border-hz-rule bg-hz-band p-5 md:p-8">
            <p className="m-0 max-w-[820px] text-base leading-[1.75] text-hz-body" dangerouslySetInnerHTML={{ __html: sanitizeWpHtml(route.desc) }} />
          </section>
      </Container>
      <Newsletter />
    </main>
  );
}
