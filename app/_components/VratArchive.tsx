import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getVratPage } from "@/lib/wordpress";
import { safe } from "@/lib/safe";
import { toSitePath } from "@/lib/routes";
import type { VratRoute } from "@/lib/routes";
import { ChevronRight } from "./icons";
import { Pagination } from "./Pagination";
import { PageHero } from "./PageHero";
import { Container } from "./SectionHeading";
import { Sidebar } from "./Sidebar";
import { GridSkeleton } from "./Skeletons";

const PER_PAGE = 8;
/** Non-uniform stagger: quick start, settling toward the end. */
const STAGGER = [0, 50, 90, 125, 155, 180, 200, 215];

/** First akshara of the title (e.g. "तु" from "तुलसी"), for the card badge. Skips "श्री"-style honorific prefixes. */
function initial(title: string): string {
  const word = title.replace(/^श्री\s+/, "").trim();
  const seg = new Intl.Segmenter("hi", { granularity: "grapheme" });
  const first = seg.segment(word)[Symbol.iterator]().next().value;
  return first?.segment ?? "ॐ";
}

async function VratCards({
  route,
  searchParams,
}: {
  route: VratRoute;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  const page = Math.max(1, Math.min(500, Number.parseInt(raw ?? "1", 10) || 1));
  const result = await safe(getVratPage(route.id, page, PER_PAGE), null);
  if (!result) return <p className="py-8 text-bz-muted">अभी व्रत कथाएँ लोड नहीं हो सकीं। कृपया थोड़ी देर बाद फिर कोशिश करें।</p>;
  if (result.posts.length === 0) {
    if (page > 1) notFound();
    return <p className="py-8 text-bz-muted">इस श्रेणी में अभी कोई व्रत कथा उपलब्ध नहीं।</p>;
  }
  return (
    <>
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-6 sm:grid-cols-2">
        {result.posts.map((v, i) => (
          <li
            key={v.id}
            className="motion-safe:animate-[bz-card-in_420ms_var(--ease-out-strong)_both]"
            style={{ animationDelay: `${STAGGER[i] ?? STAGGER[STAGGER.length - 1]}ms` }}
          >
            <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-bz-line/70 bg-white p-5 shadow-bz-vrat has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-bz-saffron hover:border-bz-saffron/40 hover:shadow-[0_14px_32px_-12px_rgba(74,48,27,0.28)] active:scale-[0.97] motion-safe:transition-[scale,box-shadow,border-color] motion-safe:duration-200 motion-safe:ease-out-strong">
              <span
                aria-hidden
                className="pointer-events-none absolute -right-3 -top-6 select-none font-heading text-[110px] leading-none text-bz-gold/10"
              >
                ॐ
              </span>
              <div className="relative flex items-start gap-4">
                <span
                  aria-hidden
                  className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-bz-gold to-bz-saffron font-heading text-xl font-semibold text-white shadow-[0_6px_14px_-6px_rgba(244,163,0,0.7)]"
                >
                  {initial(v.title)}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-bz-saffron">व्रत कथा</p>
                  <h3 className="mt-0.5 font-body text-xl font-semibold leading-snug text-bz-brown">
                    <Link href={toSitePath(v.link)} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
                      {v.title}
                    </Link>
                  </h3>
                </div>
              </div>
              {v.excerpt && <p className="relative mt-3 line-clamp-3 text-[15px] leading-relaxed text-bz-muted">{v.excerpt}</p>}
              <div aria-hidden className="min-h-4 flex-1" />
              <span className="relative inline-flex items-center gap-1.5 border-t border-dashed border-bz-line pt-4 text-base font-medium text-bz-saffron">
                कथा पढ़ें
                <ChevronRight className="motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out-strong group-hover:translate-x-1" />
              </span>
            </article>
          </li>
        ))}
      </ul>
      <Pagination basePath={`/${route.path}`} current={page} total={result.totalPages} />
    </>
  );
}

/** Vrat katha category archive (weekly, masik, ...): live hero + the category's `vrat-katha` items as cards. */
export function VratArchive({
  route,
  searchParams,
}: {
  route: VratRoute;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <main id="main" className="flex-1 bg-white">
      <PageHero
        image={route.hero}
        overlay="brown"
        title={route.heading}
        titleClassName="font-heading font-semibold"
        imageClassName="object-center"
        heightClassName="min-h-[275px] md:min-h-[375px]"
        description={route.desc}
        descriptionClassName="max-w-[780px] text-sm md:text-base"
      />
      <Container className="grid grid-cols-[minmax(0,1fr)] gap-[30px] py-6 lg:grid-cols-[minmax(0,1fr)_29.3%] lg:py-[34px]">
        <div className="flex min-w-0 flex-col">
          <header className="pb-7 pt-3">
            <p className="mb-2 inline-flex items-center gap-2 text-sm font-medium tracking-wide text-bz-saffron">
              <span aria-hidden>ॐ</span> कथा संग्रह
            </p>
            <h2 className="font-heading text-2xl font-semibold leading-[1.4] text-bz-brown md:text-[32px]">
              {route.section}
            </h2>
            <div aria-hidden className="mt-3 flex items-center gap-2">
              <span className="h-[3px] w-12 rounded-full bg-bz-saffron" />
              <span className="size-1.5 rotate-45 bg-bz-gold" />
              <span className="h-px w-24 bg-gradient-to-r from-bz-gold/70 to-transparent" />
            </div>
          </header>
          <Suspense fallback={<GridSkeleton count={4} height="h-56" />}>
            <VratCards route={route} searchParams={searchParams} />
          </Suspense>
        </div>
        <Sidebar />
      </Container>
    </main>
  );
}
