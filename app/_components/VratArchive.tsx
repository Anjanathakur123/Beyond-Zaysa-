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
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-2">
        {result.posts.map((v) => (
          <li key={v.id}>
            <article className="group relative flex h-full flex-col gap-2 rounded-xl bg-white p-5 shadow-[1px_3px_18.1px_0_rgba(255,200,89,0.19)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-bz-saffron active:scale-[0.97] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong">
              <h3 className="font-body text-xl font-semibold leading-snug text-bz-brown">
                <Link href={toSitePath(v.link)} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
                  {v.title}
                </Link>
              </h3>
              <p className="text-xs text-bz-meta">व्रत कथा</p>
              {v.excerpt && <p className="line-clamp-3 text-base leading-normal text-black">{v.excerpt}</p>}
              <span className="mt-auto inline-flex items-center gap-2 pt-3 text-base text-bz-saffron underline-offset-4 group-hover:underline">
                और पढ़ें <ChevronRight />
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
        <div className="flex min-w-0 flex-col lg:px-6">
          <h2 className="pb-5 pt-3 font-heading text-2xl font-semibold leading-[1.4] text-bz-brown md:text-[30px]">
            {route.section}
          </h2>
          <Suspense fallback={<GridSkeleton count={4} height="h-44" />}>
            <VratCards route={route} searchParams={searchParams} />
          </Suspense>
        </div>
        <Sidebar />
      </Container>
    </main>
  );
}
