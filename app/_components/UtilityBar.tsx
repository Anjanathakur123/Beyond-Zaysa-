import Link from "next/link";
import { LINKS } from "./links";
import { FacebookIcon, InstagramIcon, SearchIcon, YouTubeIcon } from "./icons";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Container } from "./SectionHeading";

const iconLink =
  "inline-flex size-11 items-center justify-center rounded-full text-[#1c1212] hover:text-bz-brown " +
  "active:scale-[0.97] motion-safe:transition-[scale,color] motion-safe:duration-150 motion-safe:ease-out-strong";

export function UtilityBar() {
  return (
    <div className="bg-[#f1f1f1] py-3">
      <Container className="flex items-center justify-between gap-3">
        <form role="search" action={`${LINKS.site}/`} method="get" className="min-w-0 flex-1 sm:max-w-[315px]">
          <label htmlFor="site-search" className="sr-only">
            Search
          </label>
          <div className="relative">
            <input
              id="site-search"
              type="search"
              name="s"
              placeholder="Search"
              autoComplete="off"
              className="h-8 w-full rounded-full border-0 bg-white pl-[13px] pr-9 text-sm text-bz-ink placeholder:text-bz-meta"
            />
            <button
              type="submit"
              aria-label="Search"
              className="absolute right-0 top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-bz-meta hover:text-bz-brown"
            >
              <SearchIcon />
            </button>
          </div>
        </form>
        <div className="-my-1.5 flex shrink-0 items-center gap-1 text-base text-[#0b0b0b] sm:gap-3">
          <Link
            href={LINKS.stories}
            className="inline-flex min-h-11 items-center rounded px-1 hover:text-bz-brown motion-safe:transition-colors"
          >
            Stories
          </Link>
          <LanguageSwitcher />
          <nav aria-label="Social media" className="flex items-center">
            <a href={LINKS.instagram} aria-label="Beyond Zasya on Instagram" className={iconLink}>
              <InstagramIcon className="size-[22px]" />
            </a>
            <a href={LINKS.facebook} aria-label="Beyond Zasya on Facebook" className={iconLink}>
              <FacebookIcon className="size-[22px]" />
            </a>
            <a href={LINKS.youtube} aria-label="Beyond Zasya on YouTube" className={iconLink}>
              <YouTubeIcon className="size-[22px]" />
            </a>
          </nav>
        </div>
      </Container>
    </div>
  );
}
