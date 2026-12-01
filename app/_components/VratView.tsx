import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { postCover, vratBody } from "@/lib/post-body";
import { hindiOnlyTitle } from "@/lib/post-html";
import { formatDateHi } from "@/lib/format";
import { getVratRoute } from "@/lib/routes";
import type { VratRoute } from "@/lib/routes";
import { getVratPage, stripTags } from "@/lib/wordpress";
import type { FullPost, Post } from "@/lib/wordpress";
import { ArticleBody } from "./ArticleBody";
import { PanchangCompact } from "./home/HomeSections";
import { listenSrc } from "@/lib/speech-text";
import { ListenBar } from "./ListenBar";
import { MoreList } from "./MoreList";
import { Newsletter } from "./Newsletter";
import { PrevNext, ShareRow, neighbours } from "./ArticleEnd";

/** "<x> की और कथाएँ" heading for the list under a katha, per vrat category. */
const MORE_HEADING: Record<string, string> = {
  "weekly-vrat-katha": "साप्ताहिक व्रत की और कथाएँ",
  "masik-vrat-katha": "मासिक व्रत की और कथाएँ",
  "amavasya-vrat-katha": "अमावस्या की और कथाएँ",
  "special-festivals-vrat-katha": "विशेष पर्वों की और कथाएँ",
  "navratri-vrat-katha": "नवरात्रि की और कथाएँ",
  "special-sadhana-vrat-katha": "विशेष साधना की और कथाएँ",
};

const readingMinutes = (html: string) => Math.max(1, Math.round(stripTags(html).split(/\s+/).filter(Boolean).length / 200));

/** Up to 100 kathas of the category (for previous / next and the "और कथाएँ" list); empty on failure. */
async function siblings(route: VratRoute | undefined): Promise<{ posts: Post[]; total: number }> {
  if (!route) return { posts: [], total: 0 };
  try {
    const page = await getVratPage(route.id, 1, 100);
    return { posts: page.posts, total: page.total || page.posts.length };
  } catch {
    return { posts: [], total: 0 };
  }
}

/**
 * Vrat katha detail: cream head band (breadcrumb, title, meta, "कथा सुनें" reader), banner, today's panchang,
 * the katha in a narrow reading column, share row, previous / next katha and more kathas of the category.
 */
export async function VratView({ post }: { post: FullPost }) {
  const route = post.category ? getVratRoute(post.category.slug) : undefined;
  const title = hindiOnlyTitle(post.title);
  const { html } = vratBody(post);
  const { posts, total } = await siblings(route);
  const { prev, next } = neighbours(posts, post.id);
  const more = posts.filter((p) => p.id !== post.id).slice(0, 4);
  const banner = postCover(post);

  return (
    <main id="main" className="flex-1 bg-hz-page font-hz-text text-hz-ink">
      <section className="border-b border-hz-rule bg-hz-band">
        <div className="mx-auto flex max-w-[1140px] flex-col gap-3 px-4 pb-6 pt-5 md:px-8 md:pb-9 md:pt-10">
          <nav aria-label="ब्रेडक्रम्ब" className="flex flex-wrap gap-2 text-sm text-hz-caption">
            <Link href="/" className="text-hz-caption underline underline-offset-2 hover:text-hz-link">
              होम
            </Link>
            <span aria-hidden>/</span>
            <Link href="/vrat-katha" className="text-hz-caption underline underline-offset-2 hover:text-hz-link">
              व्रत कथा
            </Link>
            {route && (
              <>
                <span aria-hidden>/</span>
                <Link href={`/${route.path}`} className="text-hz-caption underline underline-offset-2 hover:text-hz-link">
                  {route.heading}
                </Link>
              </>
            )}
          </nav>
          <h1 className="text-balance font-hz-display text-[32px] font-normal leading-[1.25] text-bz-brown md:text-[46px]">{title}</h1>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[15px] text-hz-body">
            {route && <span>{route.heading}</span>}
            <span>
              अपडेट: <time dateTime={post.modified}>{formatDateHi(post.modified)}</time>
            </span>
            <span>{readingMinutes(html)} मिनट में पढ़ें</span>
          </div>
          <ListenBar targetId="katha-body" title={title} audioSrc={listenSrc("vrat", post)} />
        </div>
      </section>

      <article className="mx-auto flex max-w-[1140px] flex-col gap-6 px-4 pb-10 pt-6 md:px-8 md:pb-16 md:pt-10">
        {banner && (
          <Image
            src={banner}
            alt={post.image?.alt ?? ""}
            width={post.image?.width ?? 768}
            height={post.image?.height ?? 221}
            priority
            sizes="(min-width:1140px) 1076px, 100vw"
            className="h-auto w-full rounded-xl bg-hz-rule"
          />
        )}
        <Suspense fallback={null}>
          <PanchangCompact headerLink />
        </Suspense>
        <div id="katha-body">
          <ArticleBody html={html} className="hz-prose hz-katha" />
        </div>

        <ShareRow label="यह कथा भेजें" url={post.link} title={title} />
        <PrevNext prev={prev} next={next} labels={{ prev: "पिछली कथा", next: "अगली कथा", nav: "पिछली और अगली कथा" }} />
      </article>

      {route && (
        <MoreList
          wide
          heading={MORE_HEADING[route.path] ?? `${route.heading}: और कथाएँ`}
          allHref={`/${route.path}`}
          total={total}
          posts={more}
        />
      )}
      <Newsletter />
    </main>
  );
}
