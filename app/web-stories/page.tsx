import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getWebStoriesPage } from "@/lib/wordpress";
import { safe } from "@/lib/safe";
import { FacebookIcon, LinkedInIcon, LinkIcon, TwitterIcon } from "../_components/icons";
import { PageHero } from "../_components/PageHero";
import { Pagination } from "../_components/Pagination";
import { Container } from "../_components/SectionHeading";
import { Skeleton } from "../_components/Skeletons";

export const metadata: Metadata = {
  title: "Discover Trending Web Stories | Indian Temples, Festivals & Hindu Mythology - BeyondZasya",
  description:
    "Discover Web Stories: Dive into Hindu mythology, temples across India, major festivals, gods & goddesses legends, and cultural heritage in engaging visual format.",
  alternates: { canonical: "/web-stories" },
};

const PER_PAGE = 8;
/** Publish date/time of the live "Web Stories" page, shown in its hero. */
const PAGE_DATE = "2025-09-09T09:42:00";

const share =
  "flex size-12 items-center justify-center rounded-full text-black hover:text-bz-saffron active:scale-[0.97] motion-safe:transition-[scale,color] motion-safe:duration-150 motion-safe:ease-out-strong";

const SHARE_LINKS = [
  { label: "Link", href: "https://beyondzasya.com/", Icon: LinkIcon },
  { label: "LinkedIn", href: "https://in.linkedin.com/company/zasya-solutions", Icon: LinkedInIcon },
  { label: "Twitter", href: "https://x.com/zasyasolutions", Icon: TwitterIcon },
  { label: "Facebook", href: "https://www.facebook.com/zasyasolutions", Icon: FacebookIcon },
];

function StoriesSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-5 lg:grid-cols-4" aria-hidden>
      {Array.from({ length: PER_PAGE }).map((_, i) => (
        <Skeleton key={i} className="aspect-[1/1.32] rounded-xl" />
      ))}
    </div>
  );
}

async function StoriesGrid({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  const page = Math.max(1, Math.min(500, Number.parseInt(raw ?? "1", 10) || 1));
  const result = await safe(getWebStoriesPage(page, PER_PAGE), null);
  if (!result) return <p className="py-8 text-bz-muted">अभी वेब स्टोरीज़ लोड नहीं हो सकीं। कृपया थोड़ी देर बाद फिर कोशिश करें।</p>;
  if (result.stories.length === 0) {
    if (page > 1) notFound();
    return <p className="py-8 text-bz-muted">अभी कोई वेब स्टोरी उपलब्ध नहीं।</p>;
  }
  return (
    <>
      <ul className="grid grid-cols-2 gap-5 lg:grid-cols-4">
        {result.stories.map((s) => (
          <li key={s.id}>
            {/* Web stories are AMP pages that live on WordPress, so this is a plain (same-tab) link. */}
            <a
              href={s.link}
              aria-label={s.title}
              className="group relative block aspect-[1/1.32] overflow-hidden rounded-xl bg-bz-surface-2 shadow-bz-gold active:scale-[0.97] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong"
            >
              {s.poster && (
                <Image
                  src={s.poster.url}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 300px, 50vw"
                  className="object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out-strong group-hover:scale-[1.03]"
                />
              )}
            </a>
          </li>
        ))}
      </ul>
      <Pagination basePath="/web-stories" current={page} total={result.totalPages} />
    </>
  );
}

export default function WebStoriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <main id="main" className="flex-1 bg-white">
      <PageHero
        image="https://beyondzasya.com/wp-content/uploads/2025/09/5.webp"
        overlay="none"
        title="वेब स्टोरीज"
        date={PAGE_DATE}
      />
      <Container className="py-6">
        <div className="rounded-xl bg-white p-4 shadow-bz-gold md:p-6">
          <div className="flex items-center justify-between gap-4 pb-4">
            <nav aria-label="Breadcrumb" className="text-sm leading-normal text-[#cc3366]">
              <ol className="flex flex-wrap items-center gap-x-1.5">
                <li>
                  <Link href="/" className="hover:underline">
                    Home
                  </Link>
                </li>
                <li aria-hidden>-</li>
                <li aria-current="page">Web Stories</li>
              </ol>
            </nav>
            <ul className="flex shrink-0 items-center gap-1">
              {SHARE_LINKS.map(({ label, href, Icon }) => (
                <li key={label}>
                  <a href={href} target="_blank" rel="noopener" aria-label={label} className={share}>
                    <Icon className="size-6" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <Suspense fallback={<StoriesSkeleton />}>
            <StoriesGrid searchParams={searchParams} />
          </Suspense>
        </div>
      </Container>
    </main>
  );
}
