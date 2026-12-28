import Link from "next/link";
import { ARTICLE_COPY } from "@/lib/article-copy";
import { localHref, type Lang } from "@/lib/english-path";
import { VIDEOS_PAGE_COPY } from "@/lib/page-copy";

/** Breadcrumb + h1 for /videos. Plain component (no hooks) so the server fallback and the client browser share it. */
export function VideosHeader({ lang }: { lang: Lang }) {
  const copy = VIDEOS_PAGE_COPY[lang];
  const words = ARTICLE_COPY[lang];
  return (
    <div className="flex flex-col gap-2">
      <nav aria-label={words.breadcrumb} className="flex flex-wrap gap-2 text-sm text-hz-caption">
        <Link href={localHref("/", lang)} className="hover:text-hz-link">
          {words.home}
        </Link>
        <span aria-hidden>/</span>
        <span>{copy.name}</span>
      </nav>
      <h1 className="m-0 font-hz-display text-[32px] font-normal leading-[1.2] text-bz-brown md:text-[44px]">{copy.heading}</h1>
    </div>
  );
}
