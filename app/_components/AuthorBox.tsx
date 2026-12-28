import Link from "next/link";
import { ARTICLE_COPY } from "@/lib/article-copy";
import { AUTHOR_DETAILS, authorPath, initials } from "@/lib/authors";
import { localHref, type Lang } from "@/lib/english-path";

/**
 * End-of-article author card linking to the author's page (replaces WordPress's Simple Author Box), in the page's language.
 */
export function AuthorBox({ author, lang }: { author: { name: string; slug: string }; lang: Lang }) {
  const copy = ARTICLE_COPY[lang];
  const role = AUTHOR_DETAILS[author.slug]?.role;
  return (
    <Link
      href={localHref(authorPath(author.slug), lang)}
      className="group mt-8 flex items-center gap-4 rounded-xl bg-hz-band p-4 no-underline active:scale-[0.99] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong md:p-6"
    >
      <span
        aria-hidden
        className="flex size-16 shrink-0 items-center justify-center rounded-full bg-bz-brown font-hz-display text-[26px] text-bz-saffron"
      >
        {initials(author.name)}
      </span>
      <span className="flex min-w-0 flex-col gap-0.5 font-hz-text">
        <span className="text-[13px] font-bold tracking-[0.06em] text-hz-link">{copy.authorLabel}</span>
        <span className="text-[19px] font-bold leading-[1.3] text-hz-ink group-hover:text-hz-link motion-safe:transition-colors">
          {author.name}
        </span>
        <span className="text-[15px] leading-[1.55] text-hz-body">{role ? `${role}. ` : ""}{copy.authorSeeAll}</span>
      </span>
    </Link>
  );
}
