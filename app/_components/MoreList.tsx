import Link from "next/link";
import { ARTICLE_COPY } from "@/lib/article-copy";
import { hindiOnlyTitle } from "@/lib/post-html";
import { siteHref } from "@/lib/routes";
import { hindiLang } from "@/lib/text-lang";
import type { Post } from "@/lib/wordpress";
import { localHref, type Lang } from "@/lib/english-path";
import { SITE_COPY } from "@/lib/site-copy";
import { EMPTY_COPY } from "@/lib/state-copy";
import { StateEmpty, StateError } from "./StateViews";

/**
 * "और कथाएँ / और लेख" band above the newsletter: Tiro heading, "सभी N" link to the archive, and a ruled list
 * of titles with "सुनें और पढ़ें". Shared by posts and vrat kathas. `posts` are already in the page's language
 * (cardsFor in lib/english-cards.ts); one with no English yet keeps its Hindi title, marked lang="hi".
 */
export function MoreList({
  heading,
  allHref,
  total,
  posts,
  wide = false,
  failed = false,
  lang,
}: {
  heading: string;
  allHref: string;
  total: number;
  posts: Post[];
  /** Blog posts: as wide as the site Container (1332px); vrat kathas keep the 760px reading column. */
  wide?: boolean;
  /** The list could not be fetched: show the error state (with retry) instead of an empty band. */
  failed?: boolean;
  lang: Lang;
}) {
  const copy = ARTICLE_COPY[lang];
  return (
    <section className="border-t border-hz-rule bg-hz-band">
      <div className={`mx-auto flex ${wide ? "w-full max-w-[1332px] md:py-12" : "max-w-[760px] md:px-8 md:py-12"} flex-col gap-4 px-4 py-8`}>
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-hz-display text-2xl font-normal text-bz-brown md:text-[30px]">{heading}</h2>
          {!failed && total > 0 && (
            <Link href={localHref(allHref, lang)} className="whitespace-nowrap py-2.5 text-[15px] font-semibold text-hz-link underline hover:text-bz-brown">
              {copy.allCount(total)}
            </Link>
          )}
        </div>
        {failed ? (
          <StateError lang={lang} compact />
        ) : posts.length === 0 ? (
          <StateEmpty lang={lang} compact message={EMPTY_COPY[lang].more} hub={{ href: allHref, label: SITE_COPY[lang].seeAll }} />
        ) : (
          <ul className="flex flex-col">
            {posts.map((p) => (
              <li key={p.id} className="border-t border-hz-rule-strong last:border-b">
                <a href={siteHref(p.link, lang)} className="group flex min-h-[52px] items-center justify-between gap-3 py-2 no-underline">
                  <span lang={hindiLang(p.title, lang)} className="text-lg font-semibold text-hz-ink group-hover:text-hz-link">{hindiOnlyTitle(p.title)}</span>
                  <span className="whitespace-nowrap text-sm font-semibold text-hz-link">{copy.listenAndRead}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
