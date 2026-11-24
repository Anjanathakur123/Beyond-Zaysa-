import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { CATEGORY_IDS, getPostsBySlugs, getPostsPage } from "@/lib/wordpress";
import type { Post } from "@/lib/wordpress";
import { MOST_READ_SLUGS } from "@/lib/popular";
import { formatDateHi } from "@/lib/format";
import { toSitePath } from "@/lib/routes";
import { safe } from "@/lib/safe";
import { Container } from "../_components/SectionHeading";
import { categoryLabel } from "../_components/home/HomeSections";
import { Newsletter } from "../_components/Newsletter";

export const metadata: Metadata = {
  title: "Explore - BeyondZasya",
  description: "माइथोलॉजी, हैरिटेज और कल्चर के सभी लेख एक जगह।",
};

const PER_PAGE = 9;
const MAX_PAGE = 11; // WordPress caps per_page at 100, so 9 * 11 = 99.

type Sort = "new" | "popular";
type Cat = "all" | "mythology" | "heritage" | "culture" | "news";
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const SORTS: { value: Sort; label: string }[] = [
  { value: "new", label: "नया" },
  { value: "popular", label: "सबसे लोकप्रिय" },
];
const CATS: { value: Cat; label: string }[] = [
  { value: "all", label: "सभी" },
  { value: "mythology", label: "माइथोलॉजी" },
  { value: "heritage", label: "हैरिटेज" },
  { value: "culture", label: "कल्चर" },
  { value: "news", label: "न्यूज़" },
];

/** Category slugs (WordPress) that belong to each filter group, used to filter the curated popular list. */
const GROUP_SLUGS: Record<Exclude<Cat, "all">, string[]> = {
  mythology: ["mythology", "temples", "stories", "gods"],
  heritage: ["heritage", "sacred-sites", "legends", "books"],
  culture: ["culture", "festivals", "symbols", "rituals"],
  news: ["news"],
};

function categoryIds(cat: Cat): number[] {
  if (cat === "all") {
    return [...CATEGORY_IDS.mythology, ...CATEGORY_IDS.heritage, ...CATEGORY_IDS.culture, CATEGORY_IDS.news];
  }
  return cat === "news" ? [CATEGORY_IDS.news] : [...CATEGORY_IDS[cat]];
}

function first(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

/** Build an /explore href, dropping default values so the default URL stays clean. */
function href(sort: Sort, cat: Cat, page = 1) {
  const q = new URLSearchParams();
  if (sort !== "new") q.set("sort", sort);
  if (cat !== "all") q.set("cat", cat);
  if (page > 1) q.set("page", String(page));
  const s = q.toString();
  return s ? `/explore?${s}` : "/explore";
}

const lift =
  "motion-safe:transition-[translate,box-shadow,border-color,scale] motion-safe:duration-200 motion-safe:ease-out-strong hover:-translate-y-0.5 hover:border-hz-rule-strong hover:shadow-[0_10px_24px_-12px_rgba(74,48,27,0.35)] active:scale-[0.98]";

function PostCard({ post, priority }: { post: Post; priority: boolean }) {
  const label = categoryLabel(post.category);
  return (
    <a
      href={toSitePath(post.link)}
      className={`group flex min-w-0 flex-col gap-2.5 rounded-2xl border border-hz-rule bg-white px-3 pb-5 pt-3 ${lift}`}
    >
      <div className="relative aspect-video overflow-hidden rounded-xl bg-hz-band">
        {post.image ? (
          <Image
            src={post.image.src}
            alt={post.image.alt}
            fill
            sizes="(min-width:1024px) 400px, (min-width:640px) 50vw, 100vw"
            priority={priority}
            className="object-cover"
          />
        ) : (
          <span aria-hidden className="absolute inset-0 flex items-center justify-center bg-hz-band font-hz-display text-4xl text-bz-brown/30">
            ॐ
          </span>
        )}
      </div>
      {label && (
        <span className="self-start rounded-full bg-hz-band px-2.5 py-0.5 text-[13px] font-bold text-hz-link">{label}</span>
      )}
      <span className="text-[19px] font-semibold leading-[1.45] text-hz-ink group-hover:text-hz-link">{post.title}</span>
      <span className="text-[14px] text-hz-caption">{formatDateHi(post.date)}</span>
    </a>
  );
}

function Controls({ sort, cat }: { sort: Sort; cat: Cat }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hz-rule">
      <nav aria-label="क्रम" className="flex gap-2">
        {SORTS.map((s, i) => {
          const active = s.value === sort;
          return (
            <Link
              key={s.value}
              href={href(s.value, cat)}
              scroll={false}
              aria-current={active ? "page" : undefined}
              className={`border-b-[3px] px-1 py-3 text-[17px] no-underline motion-safe:transition-colors motion-safe:duration-200 ${i === 0 ? "mr-4" : ""} ${
                active ? "border-bz-saffron font-bold text-bz-brown" : "border-transparent font-semibold text-hz-caption hover:text-bz-brown"
              }`}
            >
              {s.label}
            </Link>
          );
        })}
      </nav>
      <nav aria-label="श्रेणी" className="bz-hide-scrollbar flex max-w-full gap-2 overflow-x-auto pb-2.5">
        {CATS.map((c) => {
          const active = c.value === cat;
          return (
            <Link
              key={c.value}
              href={href(sort, c.value)}
              scroll={false}
              aria-current={active ? "page" : undefined}
              className={`flex h-11 shrink-0 items-center rounded-full px-4 text-[15px] font-semibold no-underline motion-safe:transition-[background-color,color,scale] motion-safe:duration-200 motion-safe:ease-out-strong active:scale-[0.97] ${
                active ? "bg-bz-brown text-hz-page" : "border border-[#C9B691] text-hz-ink hover:bg-hz-band"
              }`}
            >
              {c.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

const SECTION = "flex flex-col gap-7 pb-10 pt-6 md:pb-16 md:pt-10";

async function ExploreResults({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const sortRaw = first(sp.sort);
  const catRaw = first(sp.cat);
  const sort: Sort = sortRaw === "popular" ? "popular" : "new";
  const cat: Cat = CATS.some((c) => c.value === catRaw) ? (catRaw as Cat) : "all";
  const page = Math.max(1, Math.min(MAX_PAGE, Number.parseInt(first(sp.page) ?? "1", 10) || 1));

  let posts: Post[];
  let total: number;
  if (sort === "popular") {
    const curated = (await safe(getPostsBySlugs(MOST_READ_SLUGS), [])).map((p) => ({
      ...p,
      title: p.title.replace(/\s*\|\s*Beyond\s*Zasya\s*$/i, ""),
    }));
    posts = cat === "all" ? curated : curated.filter((p) => p.category && GROUP_SLUGS[cat].includes(p.category.slug));
    total = posts.length;
  } else {
    const result = await safe(getPostsPage(categoryIds(cat), 1, PER_PAGE * page), null);
    posts = result?.posts ?? [];
    total = result?.total ?? 0;
  }

  const hasMore = sort === "new" && page < MAX_PAGE && posts.length < total;

  return (
    <Container className={SECTION}>
      <Controls sort={sort} cat={cat} />
      {posts.length === 0 ? (
        <p className="py-10 text-center text-[17px] text-hz-body">इस श्रेणी में अभी कोई लेख नहीं।</p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post, i) => (
              <PostCard key={post.id} post={post} priority={i < 3} />
            ))}
          </div>
          <div className="flex flex-col items-center gap-2.5 pt-2">
            <span className="text-[14px] text-hz-caption">
              {sort === "popular" ? `${total} लेख` : `${total} में से ${posts.length} लेख`}
            </span>
            {hasMore && (
              <Link
                href={href(sort, cat, page + 1)}
                scroll={false}
                className="inline-flex h-12 items-center rounded-xl border-2 border-bz-brown px-8 text-base font-bold text-bz-brown no-underline hover:bg-bz-brown hover:text-hz-page active:scale-[0.97] motion-safe:transition-[background-color,color,scale] motion-safe:duration-200 motion-safe:ease-out-strong"
              >
                और लेख देखें
              </Link>
            )}
          </div>
        </>
      )}
    </Container>
  );
}

function ResultsSkeleton() {
  return (
    <Container className={SECTION}>
      <div aria-hidden className="flex flex-wrap items-center justify-between gap-4 border-b border-hz-rule pb-3">
        <div className="h-8 w-48 animate-pulse rounded bg-hz-band" />
        <div className="h-11 w-72 max-w-full animate-pulse rounded-full bg-hz-band" />
      </div>
      <div aria-hidden className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex flex-col gap-2.5 rounded-2xl border border-hz-rule bg-white px-3 pb-5 pt-3">
            <div className="aspect-video animate-pulse rounded-xl bg-hz-band" />
            <div className="h-5 w-20 animate-pulse rounded-full bg-hz-band" />
            <div className="h-14 animate-pulse rounded bg-hz-band" />
            <div className="h-4 w-28 animate-pulse rounded bg-hz-band" />
          </div>
        ))}
      </div>
    </Container>
  );
}

export default function ExplorePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main id="main" className="flex-1 bg-hz-page font-hz-text text-hz-ink">
      <section className="border-b border-hz-rule bg-hz-band">
        <Container className="flex flex-col gap-2.5 py-6 md:py-10">
          <nav aria-label="ब्रेडक्रम्ब" className="flex flex-wrap gap-2 text-[14px] text-hz-caption">
            <Link href="/" className="hover:text-hz-link">
              होम
            </Link>
            <span aria-hidden>/</span>
            <span>एक्सप्लोर</span>
          </nav>
          <h1 className="m-0 font-hz-display text-[32px] font-normal leading-[1.2] text-bz-brown md:text-[44px]">एक्सप्लोर</h1>
          <p className="m-0 max-w-[680px] text-[17px] leading-[1.65] text-hz-body">माइथोलॉजी, हैरिटेज और कल्चर के सभी लेख एक जगह।</p>
        </Container>
      </section>
      <Suspense fallback={<ResultsSkeleton />}>
        <ExploreResults searchParams={searchParams} />
      </Suspense>
      <Newsletter />
    </main>
  );
}
