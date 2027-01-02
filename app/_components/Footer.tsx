import Image from "next/image";
import Link from "next/link";
import { cacheLife } from "next/cache";
import { localHref, type Lang } from "@/lib/english-path";
import { SITE_COPY } from "@/lib/site-copy";
import { LINKS } from "./links";
import { CookieSettingsLink } from "./CookieConsent";

/** Every footer link is a tap target of at least 44×44px (short ones like News too), 16px text. */
const linkBase = "flex min-h-11 min-w-11 items-center self-start rounded text-[#fbe7bd] no-underline underline-offset-4 hover:underline";
const link = `${linkBase} text-base`;
const legal = `${linkBase} text-sm`;
const heading = "pb-1.5 font-hz-text text-[13px] font-semibold uppercase tracking-[0.08em] text-bz-saffron";

/** The current year in India, read again every day. */
async function CurrentYear() {
  "use cache";
  cacheLife("days");
  return new Intl.DateTimeFormat("en", { year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date());
}

/**
 * Site footer (Footer board): logo and address, then link columns (Explore, Resources, Follow us) in the page's
 * language and a legal row with Privacy Policy and Cookies Settings. The newsletter band above it is rendered by each page.
 */
export function Footer({ lang }: { lang: Lang }) {
  const copy = SITE_COPY[lang];
  const href = (path: string) => localHref(path, lang);
  return (
    <footer className="bz-on-dark bg-[#3a2414] font-hz-text text-hz-cream-text">
      <div className="mx-auto flex max-w-[1332px] flex-col gap-8 px-4 pb-6 pt-12">
        <div className="flex flex-wrap gap-10">
          <div className="flex min-w-0 flex-[2_1_280px] flex-col gap-3">
            <Image
              src="/images/site/logo.webp"
              alt="Beyond Zasya"
              width={131}
              height={40}
              translate="no"
              className="notranslate h-11 w-auto self-start"
            />
            <address className="m-0 max-w-[360px] text-[15px] not-italic leading-[1.6]">
              Zasya Solutions, 1st Floor Hall No. 102, STPI Building, SDA Complex, Kasumpti, Shimla, Himachal Pradesh 171009
            </address>
          </div>
          <nav aria-label={copy.footer.explore} className="flex flex-[1_1_150px] flex-col">
            <h2 className={heading}>{copy.footer.explore}</h2>
            <a className={link} href={href(LINKS.mythology)}>
              {copy.footer.mythology}
            </a>
            <a className={link} href={href(LINKS.heritage)}>
              {copy.nav.heritage}
            </a>
            <a className={link} href={href(LINKS.culture)}>
              {copy.nav.culture}
            </a>
            <Link className={link} href={href(LINKS.vratKatha)}>
              {copy.nav.vratKatha}
            </Link>
            <Link className={link} href={href(LINKS.stories)}>
              {copy.nav.stories}
            </Link>
          </nav>
          <nav aria-label={copy.footer.resources} className="flex flex-[1_1_150px] flex-col">
            <h2 className={heading}>{copy.footer.resources}</h2>
            <Link className={link} href={href(LINKS.news)}>
              {copy.nav.news}
            </Link>
            <Link className={link} href={href(LINKS.videos)}>
              {copy.nav.videos}
            </Link>
            <Link className={link} href={href(LINKS.about)}>
              {copy.nav.about}
            </Link>
            <Link className={link} href={href(LINKS.contact)}>
              {copy.nav.contact}
            </Link>
          </nav>
          <nav aria-label={copy.footer.follow} className="flex flex-[1_1_150px] flex-col">
            <h2 className={heading}>{copy.footer.follow}</h2>
            <a className={link} href={LINKS.instagram}>
              Instagram
            </a>
            <a className={link} href={LINKS.facebook}>
              Facebook
            </a>
            <a className={link} href={LINKS.youtube}>
              YouTube
            </a>
          </nav>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-[#5c422d] pt-5 text-sm">
          <span>© <CurrentYear /> Beyond Zasya</span>
          <div className="flex flex-wrap gap-x-5">
            <Link className={legal} href={href(LINKS.privacyPolicy)}>
              {copy.footer.privacyPolicy}
            </Link>
            <CookieSettingsLink
              lang={lang}
              className={`${legal} cursor-pointer border-0 bg-transparent p-0 font-[inherit]`}
            />
          </div>
        </div>
      </div>
    </footer>
  );
}
