import type { ReactNode } from "react";
import { Container } from "./SectionHeading";
import type { Lang } from "@/lib/english-path";
import { STATE_COPY } from "@/lib/state-copy";
import {
  ArticleGridSkeleton,
  Bone,
  StoryGridSkeleton,
  VideoGridSkeleton,
  VratCategoryCardsSkeleton,
} from "./Skeletons";

/**
 * Full-page loading states. Every page shows ONE of these (the fallback of its single page-level Suspense
 * boundary) until all of its content is ready, then the whole page appears at once: no section is ever visible
 * while another is still a skeleton. Each variant is shaped like its page (header bones + the page's own
 * card-shaped list skeleton). The 300ms fade-in delay and the single "loading" announcement live on
 * PageSkeletonFrame. The URL-decided routes ([...path], author) have no full-page skeleton: their header is
 * rendered once the route is resolved (and notFound() has run, before any Suspense boundary, so unknown URLs stay
 * a real 404), and only the list below it streams behind a list-shaped SectionSkeleton (Skeletons.tsx).
 * min-h-screen keeps the footer below the fold while loading. Fades in after 300ms so fast loads never flash it.
 */
function PageSkeletonFrame({ children, lang }: { children: ReactNode; lang: Lang }) {
  return (
    <main id="main" aria-busy="true" className="bz-skeleton-delay min-h-screen flex-1 bg-hz-page">
      <span className="sr-only" role="status">
        {STATE_COPY[lang].loading}
      </span>
      <div aria-hidden>{children}</div>
    </main>
  );
}

/** Breadcrumb + title (+ intro) bones inside the tinted header band shared by the list pages. */
function HeaderBand({ intro = true, children }: { intro?: boolean; children?: ReactNode }) {
  return (
    <section className="border-b border-hz-rule bg-hz-band">
      <Container className="flex flex-wrap items-end justify-between gap-6 py-6 md:py-10">
        <div className="flex min-w-0 flex-[2_1_420px] flex-col gap-2.5">
          <Bone className="h-4 w-40" />
          <Bone className="h-9 w-56 md:h-11" />
          {intro && <Bone className="h-5 w-full max-w-[680px]" />}
        </div>
        {children}
      </Container>
    </section>
  );
}

export function ExplorePageSkeleton({ lang }: { lang: Lang }) {
  return (
    <PageSkeletonFrame lang={lang}>
      <HeaderBand />
      <Container className="flex flex-col gap-7 pb-10 pt-6 md:pb-16 md:pt-10">
        {/* Same height as Controls (sort tabs + 44px chips). */}
        <Bone className="h-[62px] rounded-none" />
        <ArticleGridSkeleton />
      </Container>
    </PageSkeletonFrame>
  );
}

export function VideosPageSkeleton({ lang }: { lang: Lang }) {
  return (
    <PageSkeletonFrame lang={lang}>
      <HeaderBand intro={false} />
      <Container className="flex flex-col gap-8 pb-10 pt-8 md:pb-16 md:pt-12">
        <VideoGridSkeleton />
      </Container>
    </PageSkeletonFrame>
  );
}

export function WebStoriesPageSkeleton({ lang }: { lang: Lang }) {
  return (
    <PageSkeletonFrame lang={lang}>
      <HeaderBand />
      <Container className="flex flex-col gap-8 pb-10 pt-6 md:pb-16 md:pt-10">
        <StoryGridSkeleton />
      </Container>
    </PageSkeletonFrame>
  );
}

/** Mirrors /search: breadcrumb, title, the 48px search field + button, then the auto-fit article card grid. */
export function SearchPageSkeleton({ lang }: { lang: Lang }) {
  return (
    <PageSkeletonFrame lang={lang}>
      <section className="border-b border-hz-rule bg-hz-band">
        <Container className="flex flex-col gap-4 py-6 md:py-10">
          <Bone className="h-4 w-24" />
          <Bone className="h-9 w-56 md:h-11" />
          <div className="flex max-w-[560px] gap-2">
            <Bone className="h-12 flex-1 rounded-xl" />
            <Bone className="h-12 w-24 rounded-xl" />
          </div>
        </Container>
      </section>
      <Container className="flex flex-col gap-8 pb-10 pt-7 md:pb-[72px] md:pt-12">
        <ArticleGridSkeleton count={6} grid="grid grid-cols-[repeat(auto-fit,minmax(min(320px,100%),1fr))] gap-x-8 gap-y-10" />
      </Container>
    </PageSkeletonFrame>
  );
}

export function VratKathaPageSkeleton({ lang }: { lang: Lang }) {
  return (
    <PageSkeletonFrame lang={lang}>
      <HeaderBand>
        <Bone className="h-12 w-full max-w-[420px] flex-[1_1_280px] rounded-full" />
      </HeaderBand>
      <Container className="pt-6 md:pt-10">
        <Bone className="h-24 w-full rounded-2xl" />
      </Container>
      <Container className="py-8 md:py-14">
        <VratCategoryCardsSkeleton />
      </Container>
    </PageSkeletonFrame>
  );
}

export function PageSkeleton({ lang }: { lang: Lang }) {
  return (
    <main id="main" aria-busy="true" className="bz-skeleton-delay min-h-screen flex-1 bg-hz-page">
      <span className="sr-only" role="status">
        {STATE_COPY[lang].loading}
      </span>
      <Container className="pb-16 pt-6 md:pt-10">
        <div aria-hidden className="flex flex-col gap-10">
        <div className="flex flex-wrap gap-6">
          <Bone className="aspect-[4/5] min-w-0 flex-[2_1_520px] rounded-2xl md:aspect-[16/10]" />
          <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-6">
            <Bone className="aspect-video flex-1 rounded-2xl" />
            <Bone className="aspect-video flex-1 rounded-2xl" />
          </div>
        </div>
        <div className="flex flex-col gap-5">
          <Bone className="h-8 w-48" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Bone key={i} className="h-[150px] rounded-2xl md:h-[200px]" />
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-5">
          <Bone className="h-8 w-56" />
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Bone key={i} className="h-[260px] rounded-2xl" />
            ))}
          </div>
        </div>
        </div>
      </Container>
    </main>
  );
}
