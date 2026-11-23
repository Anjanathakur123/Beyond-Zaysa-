import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { CATEGORY_IDS, getLatestPosts, getPosts, getWebStories } from "@/lib/wordpress";
import type { Post } from "@/lib/wordpress";
import type { TocItem } from "@/lib/article";
import { formatDateEn } from "@/lib/format";
import { safe } from "@/lib/safe";
import { toSitePath } from "@/lib/routes";
import { LINKS } from "./links";
import { LatestPostIcon, NewsDocIcon } from "./icons";
import { Skeleton } from "./Skeletons";

const shadow = "shadow-[1px_3px_18.1px_0_rgba(255,200,89,0.19)]";

function Widget({ children, className = "", label }: { children: React.ReactNode; className?: string; label: string }) {
  return (
    <section aria-label={label} className={`rounded-xl bg-white p-4 ${shadow} ${className}`}>
      {children}
    </section>
  );
}

function WidgetHeading({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-1.5 pb-3">
      {icon}
      <h2 className="font-heading text-lg font-semibold leading-[1.4] text-bz-brown md:text-2xl">{title}</h2>
    </div>
  );
}

const thumbFrame = "relative overflow-hidden rounded-xl bg-bz-surface-2";
const lift = "motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out-strong group-hover:scale-[1.03]";

/* ---------------------------------- Latest posts ---------------------------------- */

async function LatestPostsList() {
  const posts = await safe(getLatestPosts(5), [] as Post[]);
  if (posts.length === 0) return null;
  return (
    <Widget label="लेटेस्ट पोस्ट" className="flex max-h-[465px] flex-col">
      <WidgetHeading icon={<LatestPostIcon className="size-6 shrink-0" />} title="लेटेस्ट पोस्ट" />
      <ul
        tabIndex={0}
        aria-label="लेटेस्ट पोस्ट की सूची"
        className="bz-hide-scrollbar flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto rounded-lg"
      >
        {posts.map((p) => (
          <li key={p.id} className="group relative flex min-h-[76px] items-center gap-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-bz-saffron active:scale-[0.97] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong">
            <div className={`${thumbFrame} size-[76px] shrink-0`}>
              {p.image && <Image src={p.image.src} alt="" fill sizes="76px" className={`object-cover ${lift}`} />}
            </div>
            <div className="flex min-w-0 flex-col gap-2">
              <h3 className="line-clamp-2 font-body text-sm font-normal leading-[1.4] text-bz-brown">
                <Link href={toSitePath(p.link)} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
                  {p.title}
                </Link>
              </h3>
              <time dateTime={p.date} className="text-sm leading-[18px] text-[#8f8f8f]">
                {formatDateEn(p.date)}
              </time>
            </div>
          </li>
        ))}
      </ul>
    </Widget>
  );
}

/* ------------------------------------ News ------------------------------------ */

async function LatestNewsList() {
  const posts = await safe(getPosts([CATEGORY_IDS.news], 2), [] as Post[]);
  if (posts.length === 0) return null;
  return (
    <Widget label="लेटेस्ट न्यूज">
      <WidgetHeading icon={<NewsDocIcon className="size-6 shrink-0" />} title="लेटेस्ट न्यूज़" />
      <ul className="flex flex-col gap-4">
        {posts.map((p) => (
          <li key={p.id} className="group relative flex flex-col gap-3 pb-4 first:border-b-[0.5px] first:border-[#6d6d6d] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-bz-saffron">
            <div className={`${thumbFrame} h-[115px] w-full`}>
              {p.image && <Image src={p.image.src} alt="" fill sizes="350px" className={`object-cover ${lift}`} />}
            </div>
            <h3 className="font-body text-sm font-normal leading-normal text-black">
              <Link href={toSitePath(p.link)} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
                {p.title}
              </Link>
            </h3>
            <time dateTime={p.date} className="text-sm leading-[18px] text-[#8f8f8f]">
              {formatDateEn(p.date)}
            </time>
          </li>
        ))}
      </ul>
    </Widget>
  );
}

async function PopularNewsList() {
  const posts = await safe(getPosts([CATEGORY_IDS.news], 3), [] as Post[]);
  if (posts.length === 0) return null;
  return (
    <Widget label="लोकप्रिय न्यूज">
      <WidgetHeading icon={<NewsDocIcon className="size-6 shrink-0" />} title="लोकप्रिय न्यूज़" />
      <ul tabIndex={0} aria-label="लोकप्रिय न्यूज़ की सूची" className="bz-hide-scrollbar flex max-h-[520px] flex-col gap-4 overflow-y-auto rounded-lg">
        {posts.map((p) => (
          <li key={p.id} className="group relative flex flex-col gap-3 border-b-[0.5px] border-[#6d6d6d] pb-4 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-bz-saffron">
            <div className={`${thumbFrame} h-[154px] w-full`}>
              {p.image && <Image src={p.image.src} alt="" fill sizes="350px" className={`object-cover ${lift}`} />}
              {p.category && (
                <span className="absolute bottom-2.5 left-0 rounded-r bg-bz-saffron px-2 py-1 text-sm leading-none text-white">
                  {p.category.name}
                </span>
              )}
            </div>
            <p className="line-clamp-2 text-sm leading-[1.6] text-black">
              <Link href={toSitePath(p.link)} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
                {p.excerpt || p.title}
              </Link>
            </p>
            <time dateTime={p.date} className="text-sm leading-[18px] text-[#8f8f8f]">
              {formatDateEn(p.date)}
            </time>
          </li>
        ))}
      </ul>
      <Link
        href={LINKS.news}
        className="mt-3 inline-flex min-h-11 items-center text-base font-medium text-bz-saffron hover:underline"
      >
        सभी देखें
      </Link>
    </Widget>
  );
}

/* ---------------------------------- Web stories ---------------------------------- */

async function StoriesGrid() {
  const stories = await safe(getWebStories(4), []);
  if (stories.length === 0) return null;
  return (
    <Widget label="वेब स्टोरीज़">
      <WidgetHeading icon={<NewsDocIcon className="size-6 shrink-0" />} title="वेब स्टोरीज़" />
      <ul className="grid grid-cols-2 gap-3 pt-2">
        {stories.map((s) => (
          <li key={s.id}>
            <a
              href={s.link}
              aria-label={s.title}
              className="group relative block aspect-[1.46] overflow-hidden rounded-xl bg-bz-surface-2 active:scale-[0.97] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong"
            >
              {s.poster && <Image src={s.poster.url} alt="" fill sizes="170px" className={`object-cover ${lift}`} />}
            </a>
          </li>
        ))}
      </ul>
      <div className="flex justify-end pt-3">
        <Link href={LINKS.stories} className="inline-flex min-h-11 items-center text-base font-medium text-bz-saffron hover:underline">
          सभी देखें
        </Link>
      </div>
    </Widget>
  );
}

/* ------------------------------------- TOC ------------------------------------- */

function numberToc(items: TocItem[]) {
  let h2 = 0;
  let h3 = 0;
  return items.map((it) => {
    if (it.level === 2) {
      h2 += 1;
      h3 = 0;
      return { ...it, num: `1.${h2}.`, depth: 1 };
    }
    h3 += 1;
    return { ...it, num: `1.${Math.max(h2, 1)}.${h3}.`, depth: 2 };
  });
}

/** "इस लेख में": numbered box list ("1." for the article title, "1.1" for each h2, "1.1.1" for h3). */
export function TocWidget({ rootTitle, items }: { rootTitle: string; items: TocItem[] }) {
  const rows = numberToc(items);
  return (
    <Widget label="इस लेख में" className="!p-4">
      <h2 className="pb-3 text-center font-heading text-[21px] leading-[1.4] text-bz-brown">इस लेख में</h2>
      <ol className="bz-hide-scrollbar flex max-h-[420px] flex-col gap-2 overflow-y-auto">
        <li>
          <a href="#article-top" className={tocLink}>
            <span className="mr-2 font-bold">1.</span>
            {rootTitle}
          </a>
        </li>
        {rows.map((r) => (
          <li key={r.id} style={{ marginLeft: r.depth * 32 }}>
            <a href={`#${r.id}`} className={tocLink}>
              <span className="mr-2 font-bold">{r.num}</span>
              {r.text}
            </a>
          </li>
        ))}
      </ol>
    </Widget>
  );
}

const tocLink =
  "block rounded bg-[rgba(57,35,20,0.18)] p-2 text-sm leading-[1.4] text-black hover:bg-[rgba(57,35,20,0.26)] active:scale-[0.97] motion-safe:transition-[scale,background-color] motion-safe:duration-150 motion-safe:ease-out-strong";

/* ------------------------------------ Shell ------------------------------------ */

/**
 * Right column. `videos` drops "लेटेस्ट न्यूज" too (live videos page). `news` puts "लोकप्रिय न्यूज" first and drops "लेटेस्ट न्यूज"; `article` puts the TOC first.
 * Sticky on desktop like the live template, bounded to the viewport so tall stacks stay reachable.
 */
export function Sidebar({
  variant = "default",
  toc,
}: {
  variant?: "default" | "news" | "article" | "videos";
  toc?: { rootTitle: string; items: TocItem[] };
}) {
  return (
    <aside
      aria-label="साइडबार"
      className="bz-hide-scrollbar flex min-w-0 flex-col gap-[30px] md:grid md:grid-cols-2 md:items-start lg:flex lg:items-stretch lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:self-start lg:overflow-y-auto lg:-m-3 lg:p-3"
    >
      {variant === "article" && toc && <TocWidget rootTitle={toc.rootTitle} items={toc.items} />}
      {variant === "news" && (
        <Suspense fallback={<Skeleton className="h-[430px]" />}>
          <PopularNewsList />
        </Suspense>
      )}
      <Suspense fallback={<Skeleton className="h-[465px]" />}>
        <LatestPostsList />
      </Suspense>
      {variant !== "news" && variant !== "videos" && (
        <Suspense fallback={<Skeleton className="h-[320px]" />}>
          <LatestNewsList />
        </Suspense>
      )}
      <Suspense fallback={<Skeleton className="h-[340px]" />}>
        <StoriesGrid />
      </Suspense>
    </aside>
  );
}
