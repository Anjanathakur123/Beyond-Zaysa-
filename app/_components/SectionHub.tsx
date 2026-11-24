import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { CATEGORY_COPY } from "@/lib/category-copy";
import { CATEGORY_ROUTES, categoryIdsFor, toSitePath } from "@/lib/routes";
import type { CategoryRoute } from "@/lib/routes";
import { getPostsPage, stripTags } from "@/lib/wordpress";
import { getLatestVideos } from "@/lib/youtube";
import { formatDateHi } from "@/lib/format";
import { safe } from "@/lib/safe";
import { LINKS } from "./links";
import { IntroCard } from "./IntroCard";
import { Container } from "./SectionHeading";
import { Skeleton } from "./Skeletons";
import { categoryLabel } from "./home/HomeSections";
import { ArticleCard, Thumb, cleanTitle, lift } from "./ArticleCard";
import { CHILD_ORDER, SUB_NAME } from "@/lib/category-names";
import { Newsletter } from "./Newsletter";

const SUB_DESC: Record<string, string> = {
  temples: "हिमाचल और देश भर के मंदिरों का इतिहास, कथा और यात्रा गाइड।",
  stories: "कहानियाँ जो मंदिरों की उत्पत्ति और माइथोलॉजी बताती हैं।",
  gods: "देवता, उनके रूप और उनसे जुड़ी मान्यताएँ।",
  "sacred-sites": "पवित्र तीर्थ, धाम और स्थान जिनसे आस्था और इतिहास जुड़े हैं।",
  legends: "पौराणिक नायक और महापुरुष, उनका जीवन और उनकी गाथाएँ।",
  books: "धर्म, इतिहास और संस्कृति पर पढ़ने लायक ग्रंथ और पुस्तकें।",
  festivals: "त्योहारों की कथा, महत्व और उन्हें मनाने की परंपराएँ।",
  symbols: "धार्मिक प्रतीकों का अर्थ और उनके पीछे की मान्यताएँ।",
  rituals: "पूजा-पाठ, संस्कार और रीति-रिवाज, उनका तरीका और महत्व।",
};

const stripEmoji = (t: string) => t.replace(/[\p{Extended_Pictographic}️‍]/gu, "").replace(/\s{2,}/g, " ").trim();
async function SubCategoryCards({ route }: { route: CategoryRoute }) {
  const children = (CHILD_ORDER[route.path] ?? route.children).map((p) => CATEGORY_ROUTES[p]);
  const totals = await Promise.all(children.map((c) => safe(getPostsPage([c.id], 1, 1).then((r) => r.total), 0)));
  return (
    <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 md:grid-cols-3">
      {children.map((child, i) => (
        <li key={child.path} className="flex">
          <Link
            href={`/${child.path}`}
            className={`flex w-full min-w-0 flex-col gap-1.5 rounded-2xl border border-hz-rule bg-white p-6 no-underline ${lift}`}
          >
            <span className="flex items-baseline justify-between gap-3">
              <span className="font-hz-display text-[26px] text-bz-brown">{SUB_NAME[child.slug] ?? child.name}</span>
              {totals[i] > 0 && <span className="whitespace-nowrap text-sm font-bold text-hz-link">{totals[i]} लेख</span>}
            </span>
            <span className="text-base leading-[1.6] text-hz-body">{SUB_DESC[child.slug]}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function SubCategoryCardsSkeleton() {
  return (
    <div aria-hidden className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-[120px] rounded-2xl border border-hz-rule bg-white" />
      ))}
    </div>
  );
}

async function LatestArticles({ route }: { route: CategoryRoute }) {
  const copy = CATEGORY_COPY[route.slug];
  const result = await safe(getPostsPage(categoryIdsFor(route), 1, 7), null);
  const posts = result?.posts ?? [];
  const total = result?.total ?? 0;
  const [featured, ...rest] = posts;
  const label = featured ? categoryLabel(featured.category) : null;
  return (
    <Container className="flex flex-col gap-8 pb-10 pt-2 md:pb-16">
      <h2 className="border-b-2 border-bz-brown pb-2.5 font-hz-display text-[26px] font-normal text-bz-brown md:text-[32px]">नए लेख</h2>
      {!featured ? (
        <p className="text-hz-body">इस श्रेणी में अभी कोई लेख नहीं।</p>
      ) : (
        <>
          <a href={toSitePath(featured.link)} className="group flex flex-wrap items-center gap-8 active:scale-[0.99] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong">
            <div className="relative aspect-video min-w-0 flex-[3_1_420px] overflow-hidden rounded-xl bg-hz-band">
              <Thumb post={featured} sizes="(min-width:1024px) 760px, 100vw" priority />
            </div>
            <span className="flex min-w-0 flex-[2_1_320px] flex-col gap-2.5">
              {label && <span className="text-[13px] font-bold tracking-[0.06em] text-hz-link">{label}</span>}
              <span className="font-hz-display text-2xl leading-[1.3] text-hz-ink group-hover:text-hz-link md:text-[30px]">{cleanTitle(featured.title)}</span>
              {featured.excerpt && <span className="line-clamp-3 text-base leading-[1.65] text-hz-body">{featured.excerpt}</span>}
              <span className="text-sm text-hz-caption">{formatDateHi(featured.date)}</span>
            </span>
          </a>
          {rest.length > 0 && (
            <div className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((p) => (
                <ArticleCard key={p.id} post={p} priority={false} />
              ))}
            </div>
          )}
          <div className="flex justify-center">
            <Link
              href={`/explore?cat=${route.slug}`}
              className="flex h-12 items-center rounded-xl border-2 border-bz-brown px-8 text-base font-bold text-bz-brown no-underline hover:bg-bz-brown hover:text-hz-page active:scale-[0.97] motion-safe:transition-[scale,background-color,color] motion-safe:duration-150 motion-safe:ease-out-strong"
            >
              {total > 0 ? `${copy.label} के सभी ${total} लेख` : "सभी लेख देखें"}
            </Link>
          </div>
        </>
      )}
    </Container>
  );
}

function LatestArticlesSkeleton() {
  return (
    <Container className="flex flex-col gap-8 pb-10 pt-2 md:pb-16">
      <div aria-hidden className="border-b-2 border-bz-brown/20 pb-2.5">
        <Skeleton className="h-9 w-32" />
      </div>
      <Skeleton className="aspect-video w-full md:aspect-[21/7]" />
      <div aria-hidden className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex flex-col gap-2.5 rounded-2xl border border-hz-rule bg-white px-3 pb-5 pt-3">
            <Skeleton className="aspect-video w-full rounded-xl" />
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ))}
      </div>
    </Container>
  );
}

async function VideoBand() {
  const video = (await safe(getLatestVideos(1), []))[0];
  if (!video) return null;
  const title = stripEmoji(video.title);
  return (
    <section aria-label="लेटेस्ट वीडियो" className="bg-[#3A2414] text-[#F3E7D3]">
      <Container className="flex flex-wrap items-center gap-8 py-6 md:py-10">
        <a
          href={video.url}
          target="_blank"
          rel="noopener"
          aria-label={`वीडियो चलाएँ: ${title}`}
          className="group relative block aspect-video min-w-0 flex-[3_1_420px] overflow-hidden rounded-xl active:scale-[0.99] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong"
        >
          <Image src={video.thumbnail} alt="" fill sizes="(min-width:1024px) 760px, 100vw" className="object-cover" />
          <span className="absolute left-1/2 top-1/2 flex size-[68px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-bz-saffron motion-safe:transition-[scale] motion-safe:duration-200 motion-safe:ease-out-strong group-hover:scale-105">
            <svg aria-hidden width="26" height="26" viewBox="0 0 24 24" fill="#2B1A0E">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
          <span className="sr-only">(YouTube पर नए टैब में खुलेगा)</span>
        </a>
        <div className="flex min-w-0 flex-[2_1_300px] flex-col gap-3">
          <span className="text-[13px] font-bold tracking-[0.06em] text-[#F4A300]">लेटेस्ट वीडियो</span>
          <h2 className="font-hz-display text-2xl font-normal leading-[1.3] text-white md:text-[30px]">{title}</h2>
          <Link href={LINKS.videos} className="inline-flex min-h-11 items-center self-start py-2.5 text-base font-bold text-[#F4A300] hover:underline">
            सभी वीडियो देखें
          </Link>
        </div>
      </Container>
    </section>
  );
}

function VideoBandSkeleton() {
  return (
    <div aria-hidden className="bg-[#3A2414]">
      <Container className="flex flex-wrap items-center gap-8 py-6 md:py-10">
        <div className="aspect-video min-w-0 flex-[3_1_420px] animate-pulse rounded-xl bg-white/10" />
        <div className="flex min-w-0 flex-[2_1_300px] flex-col gap-3">
          <div className="h-4 w-28 animate-pulse rounded bg-white/10" />
          <div className="h-16 w-full animate-pulse rounded bg-white/10" />
        </div>
      </Container>
    </div>
  );
}

export function SectionHub({ route }: { route: CategoryRoute }) {
  const copy = CATEGORY_COPY[route.slug];
  return (
    <main id="main" className="flex-1 bg-hz-page font-hz-text text-hz-ink">
      <section className="border-b border-hz-rule bg-hz-band">
        <Container className="flex flex-col gap-2.5 py-6 md:py-10">
          <nav aria-label="ब्रेडक्रम्ब" className="flex flex-wrap gap-2 text-sm text-hz-caption">
            <Link href="/" className="text-hz-caption">
              होम
            </Link>
            <span aria-hidden>/</span>
            <span>{copy.title}</span>
          </nav>
          <h1 className="font-hz-display text-[32px] font-normal leading-[1.2] text-bz-brown md:text-[44px]">{copy.title}</h1>
          <p className="max-w-[720px] text-[17px] leading-[1.7] text-hz-body">{stripTags(copy.desc)}</p>
        </Container>
      </section>
      <Container className="py-6 md:py-10">
        <Suspense fallback={<SubCategoryCardsSkeleton />}>
          <SubCategoryCards route={route} />
        </Suspense>
      </Container>
      <Suspense fallback={<LatestArticlesSkeleton />}>
        <LatestArticles route={route} />
      </Suspense>
      <IntroCard intro={copy.intro} more={copy.more} />
      <Suspense fallback={<VideoBandSkeleton />}>
        <VideoBand />
      </Suspense>
      <Newsletter />
    </main>
  );
}
