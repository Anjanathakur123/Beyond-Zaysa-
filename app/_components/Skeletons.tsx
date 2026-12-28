import type { ReactNode } from "react";
import type { Lang } from "@/lib/english-path";
import { STATE_COPY } from "@/lib/state-copy";

const times = (n: number) => Array.from({ length: n }, (_, i) => i);

/**
 * One placeholder block. The fill is the site's rule colour (#EADFCB) and only the opacity pulses
 * (motion-safe), so reduced-motion readers get a calm static block. The 300ms delay and the "loading"
 * announcement live once on the frame around it: the whole-page skeleton (PageSkeleton.tsx) or, for a single
 * list that streams inside an already-visible page, SectionSkeleton below.
 */
export function Bone({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`block rounded-lg bg-hz-rule motion-safe:animate-pulse ${className}`} />;
}

/** Mirrors ArticleCard: same frame, 16:9 thumb, two title lines, two excerpt lines, date. */
function ArticleCardBones() {
  return (
    <div className="flex min-w-0 flex-col gap-2.5 rounded-2xl border border-hz-rule bg-white px-3 pb-5 pt-3">
      <Bone className="aspect-video rounded-xl" />
      <Bone className="h-5 w-full" />
      <Bone className="h-5 w-2/3" />
      <Bone className="h-4 w-full" />
      <Bone className="h-4 w-4/5" />
      <Bone className="h-3.5 w-24" />
    </div>
  );
}

const ARTICLE_GRID = "grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3";

/** `grid` overrides the column layout for lists that use their own (author, search: auto-fit 320px columns). */
export function ArticleGridSkeleton({ count = 9, grid = ARTICLE_GRID }: { count?: number; grid?: string } = {}) {
  return (
    <div className={grid}>
      {times(count).map((i) => (
        <ArticleCardBones key={i} />
      ))}
    </div>
  );
}

/**
 * Frame for a list skeleton that streams inside a page whose header is already on screen (the Suspense fallback
 * of one list). Same contract as the page frame: fades in after 300ms so fast loads never flash it, and
 * announces "loading" once to screen readers.
 */
export function SectionSkeleton({ className = "", children, lang }: { className?: string; children: ReactNode; lang: Lang }) {
  return (
    <div aria-busy="true" className="bz-skeleton-delay">
      <span className="sr-only" role="status">
        {STATE_COPY[lang].loading}
      </span>
      <div aria-hidden className={className}>
        {children}
      </div>
    </div>
  );
}

/** Mirrors the sub-category listing: sibling tabs row with the count, then the article card grid. */
export function CategoryListingSkeleton({ lang }: { lang: Lang }) {
  return (
    <SectionSkeleton lang={lang} className="flex flex-col gap-7">
      <div className="flex items-center justify-between gap-3 border-b border-hz-rule pb-2.5 pt-3">
        {/* Clipped like the real tab row (which scrolls), so the skeleton never widens the page on phones. */}
        <div className="flex min-w-0 gap-5 overflow-hidden">
          {times(4).map((i) => (
            <Bone key={i} className="h-5 w-20 shrink-0" />
          ))}
        </div>
        <Bone className="h-4 w-14 shrink-0" />
      </div>
      <ArticleGridSkeleton />
    </SectionSkeleton>
  );
}

/** Mirrors the vrat category list: heading + count row, then 72px rows (number, title + line, chevron circle). */
export function VratListSkeleton({ lang }: { lang: Lang }) {
  return (
    <SectionSkeleton lang={lang} className="flex flex-col gap-5">
      <div className="flex items-baseline justify-between gap-4">
        <Bone className="h-8 w-48 md:h-9" />
        <Bone className="h-4 w-16" />
      </div>
      <div className="flex flex-col overflow-hidden rounded-2xl border border-hz-rule bg-white">
        {times(7).map((i) => (
          <div key={i} className={`flex min-h-[72px] items-center gap-4 px-3.5 py-4 md:px-6 ${i > 0 ? "border-t border-hz-rule" : ""}`}>
            <Bone className="h-6 w-8 shrink-0 md:w-10" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Bone className="h-5 w-3/5" />
              <Bone className="h-4 w-2/5" />
            </div>
            <Bone className="size-11 shrink-0 rounded-full" />
          </div>
        ))}
      </div>
    </SectionSkeleton>
  );
}

/** Mirrors the news archive: 16:9 lead story (date, two title lines, excerpt), then thumbnail rows. */
export function NewsListSkeleton({ lang }: { lang: Lang }) {
  return (
    <SectionSkeleton lang={lang} className="flex flex-col">
      <div className="flex flex-col gap-3.5 pb-7">
        <Bone className="aspect-video rounded-xl" />
        <Bone className="h-4 w-28" />
        <Bone className="h-8 w-full md:h-10" />
        <Bone className="h-8 w-2/3 md:h-10" />
        <Bone className="h-5 w-full" />
      </div>
      {times(5).map((i) => (
        <div key={i} className={`flex items-start gap-4 border-t border-hz-rule py-5 ${i === 4 ? "border-b" : ""}`}>
          <Bone className="aspect-[4/3] w-[104px] shrink-0 rounded-xl md:w-[200px]" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Bone className="h-4 w-24" />
            <Bone className="h-5 w-full" />
            <Bone className="h-5 w-3/4" />
          </div>
        </div>
      ))}
    </SectionSkeleton>
  );
}

/** Mirrors the "और लेख" band (MoreList): heading + "सभी N" link, then ruled 52px title rows. */
export function MoreListSkeleton({ wide = false, lang }: { wide?: boolean; lang: Lang }) {
  return (
    <section aria-busy="true" className="border-t border-hz-rule bg-hz-band">
      <div
        className={`bz-skeleton-delay mx-auto flex ${wide ? "w-full max-w-[1332px] md:py-12" : "max-w-[760px] md:px-8 md:py-12"} flex-col gap-4 px-4 py-8`}
      >
        <span className="sr-only" role="status">
          {STATE_COPY[lang].loading}
        </span>
        <div aria-hidden className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between gap-4">
            <Bone className="h-8 w-56 md:h-9" />
            <Bone className="h-4 w-14" />
          </div>
          <div className="flex flex-col">
            {times(4).map((i) => (
              <div key={i} className="flex min-h-[52px] items-center justify-between gap-3 border-t border-hz-rule-strong py-2 last:border-b">
                <Bone className="h-5 w-3/5" />
                <Bone className="h-4 w-20" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Mirrors the /vrat-katha category cards: title row, three 48px link rows, footer row. */
export function VratCategoryCardsSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Bone className="h-8 w-48 md:h-9" />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {times(6).map((i) => (
          <div key={i} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-hz-rule bg-white">
            <div className="flex items-baseline justify-between gap-3 px-5 pb-3 pt-5">
              <Bone className="h-7 w-1/2" />
              <Bone className="h-4 w-16" />
            </div>
            {times(3).map((r) => (
              <div key={r} className="flex min-h-12 items-center border-t border-hz-rule px-5 py-2">
                <Bone className="h-5 w-4/5" />
              </div>
            ))}
            <div className="flex min-h-12 items-center border-t border-hz-rule px-5">
              <Bone className="h-4 w-1/3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Mirrors the /web-stories grid: 9:16 poster plus a two-line caption area. */
export function StoryGridSkeleton() {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(150px,100%),1fr))] gap-3 md:grid-cols-[repeat(auto-fill,minmax(200px,1fr))] md:gap-5">
      {times(10).map((i) => (
        <div key={i} className="flex flex-col overflow-hidden rounded-2xl border border-hz-rule bg-white">
          <Bone className="aspect-[9/16] rounded-none" />
          <div className="flex min-h-[calc(2.8em+1.25rem)] flex-col gap-2 px-3 py-2.5">
            <Bone className="h-4 w-full" />
            <Bone className="h-4 w-3/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Mirrors the /videos grid cards: 16:9 player and a two-line title. */
export function VideoGridSkeleton() {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(320px,100%),1fr))] gap-x-8 gap-y-9">
      {times(6).map((i) => (
        <div key={i} className="flex flex-col gap-2.5">
          <Bone className="aspect-video rounded-xl" />
          <Bone className="h-5 w-full" />
          <Bone className="h-5 w-2/3" />
        </div>
      ))}
    </div>
  );
}
