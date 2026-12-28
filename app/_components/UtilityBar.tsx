import Link from "next/link";
import { localHref, type Lang } from "@/lib/english-path";
import { SITE_COPY } from "@/lib/site-copy";
import { LINKS } from "./links";
import { LanguageToggle } from "./LanguageSwitcher";

const textLink = "inline-flex min-h-11 items-center rounded text-bz-brown hover:underline underline-offset-4";

/**
 * Cream utility strip above the desktop header (Header board): search on the left; web stories, language and
 * social links on the right. On smaller screens these live in the mobile header and menu instead.
 */
export function UtilityBar({ lang }: { lang: Lang }) {
  const copy = SITE_COPY[lang];
  return (
    <div className="hidden border-b border-hz-rule bg-hz-band font-hz-text lg:block">
      <div className="mx-auto flex h-12 max-w-[1332px] items-center justify-between gap-6 px-4">
        <form
          role="search"
          action={localHref(LINKS.search, lang)}
          method="get"
          className="flex h-9 w-[280px] items-center gap-2 rounded-full border border-[#c9b691] bg-white px-3.5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-bz-brown"
        >
          <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6B5645" strokeWidth="2" strokeLinecap="round">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <label htmlFor="hdr-search" className="sr-only">
            {copy.header.search}
          </label>
          <input
            id="hdr-search"
            type="search"
            name="q"
            autoComplete="off"
            placeholder={copy.header.searchPlaceholder}
            className="w-full min-w-0 border-0 bg-transparent text-[15px] text-hz-ink outline-none placeholder:text-hz-caption"
          />
        </form>
        <div className="flex items-center gap-5 text-sm">
          <Link href={localHref(LINKS.stories, lang)} className={`${textLink} font-bold`}>
            {copy.nav.stories}
          </Link>
          <LanguageToggle />
          <a href={LINKS.instagram} className={textLink}>
            Instagram
          </a>
          <a href={LINKS.facebook} className={textLink}>
            Facebook
          </a>
          <a href={LINKS.youtube} className={textLink}>
            YouTube
          </a>
        </div>
      </div>
    </div>
  );
}
