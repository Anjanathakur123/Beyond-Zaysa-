import Image from "next/image";
import Link from "next/link";
import { LINKS } from "./links";
import { DesktopNav, MobileNav } from "./SiteNav";

function Logo({ mobile }: { mobile?: boolean }) {
  return (
    <Link
      href={LINKS.home}
      translate="no"
      aria-label="Beyond Zasya, होम"
      className="notranslate flex h-11 shrink-0 items-center rounded"
    >
      <Image
        src="/images/site/logo.webp"
        alt="Beyond Zasya"
        width={131}
        height={40}
        priority
        className={mobile ? "h-9 w-auto" : "h-11 w-auto"}
      />
    </Link>
  );
}

/**
 * Site header (Header and M-Header boards). Desktop: brown bar with the logo and the Hindi main menu, the three
 * hubs at the top level. Mobile: brown bar (logo, language, search, menu) over a scrolling section strip.
 */
export function Header() {
  return (
    <header className="relative z-30 font-hz-text">
      <div className="bz-on-dark hidden border-b-[3px] border-bz-saffron bg-bz-brown lg:block">
        <div className="mx-auto flex h-[72px] max-w-[1332px] items-center justify-between gap-8 px-4">
          <Logo />
          <DesktopNav />
        </div>
      </div>
      <div className="lg:hidden">
        <MobileNav logo={<Logo mobile />} />
      </div>
    </header>
  );
}
