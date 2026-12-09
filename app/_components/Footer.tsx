import Image from "next/image";
import Link from "next/link";
import { LINKS } from "./links";
import { CookieSettingsLink } from "./CookieConsent";

/** Every footer link is a tap target of at least 44×44px (short ones like न्यूज़ too), 16px text. */
const linkBase = "flex min-h-11 min-w-11 items-center self-start rounded text-[#fbe7bd] no-underline underline-offset-4 hover:underline";
const link = `${linkBase} text-base`;
const legal = `${linkBase} text-sm`;
const heading = "pb-1.5 font-hz-text text-[13px] font-semibold uppercase tracking-[0.08em] text-bz-saffron";

/**
 * Site footer (Footer board): logo and address, then Hindi link columns (एक्सप्लोर, रिसोर्स, फ़ॉलो करें) and a
 * legal row with Privacy Policy and Cookies Settings. The newsletter band above it is rendered by each page.
 */
export function Footer() {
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
          <nav aria-label="एक्सप्लोर" className="flex flex-[1_1_150px] flex-col">
            <h2 className={heading}>एक्सप्लोर</h2>
            <a className={link} href={LINKS.mythology}>
              हिंदू माइथोलॉजी
            </a>
            <a className={link} href={LINKS.heritage}>
              हैरिटेज
            </a>
            <a className={link} href={LINKS.culture}>
              कल्चर
            </a>
            <Link className={link} href={LINKS.vratKatha}>
              व्रत कथा
            </Link>
            <Link className={link} href={LINKS.stories}>
              वेब स्टोरी
            </Link>
          </nav>
          <nav aria-label="रिसोर्स" className="flex flex-[1_1_150px] flex-col">
            <h2 className={heading}>रिसोर्स</h2>
            <Link className={link} href={LINKS.news}>
              न्यूज़
            </Link>
            <Link className={link} href={LINKS.videos}>
              वीडियो
            </Link>
            <Link className={link} href={LINKS.about}>
              हमारे बारे में
            </Link>
            <Link className={link} href={LINKS.contact}>
              संपर्क
            </Link>
          </nav>
          <nav aria-label="फ़ॉलो करें" className="flex flex-[1_1_150px] flex-col">
            <h2 className={heading}>फ़ॉलो करें</h2>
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
          <span>© 2026 Beyond Zasya</span>
          <div className="flex flex-wrap gap-x-5">
            <Link className={legal} href={LINKS.privacyPolicy}>
              Privacy Policy
            </Link>
            <CookieSettingsLink
              className={`${legal} cursor-pointer border-0 bg-transparent p-0 font-[inherit]`}
            />
          </div>
        </div>
      </div>
    </footer>
  );
}
