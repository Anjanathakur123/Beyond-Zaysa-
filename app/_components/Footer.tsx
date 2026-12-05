import Link from "next/link";
import { LINKS } from "./links";
import { FacebookIcon, InstagramIcon, YouTubeIcon } from "./icons";
import { Container } from "./SectionHeading";

const link =
  "inline-flex min-h-11 items-center rounded text-xs text-white hover:underline lg:min-h-7";
const title = "text-base font-medium text-white";
const social =
  "inline-flex size-11 items-center justify-center rounded-full text-white hover:text-bz-gold active:scale-[0.97] motion-safe:transition-[scale,color] motion-safe:duration-150 motion-safe:ease-out-strong";

export function Footer() {
  return (
    <footer className="bg-bz-ink text-white">
      <Container className="grid grid-cols-[minmax(0,1fr)] gap-8 pb-8 pt-[70px] sm:grid-cols-2 lg:grid-cols-[1.7fr_1fr_1fr_0.9fr] lg:gap-6">
        <div>
          <h2 className={title}>Address</h2>
          <address className="mt-4 max-w-[260px] text-xs not-italic leading-[1.5] text-white">
            Zasya Solutions, 1st Floor Hall No. 102, STPI Building, SDA Complex, Kasumpti, Shimla, Himachal Pradesh 171009
          </address>
        </div>
        <nav aria-label="Explore">
          <h2 className={title}>Explore</h2>
          <ul className="mt-3">
            <li><a className={link} href={LINKS.mythology}>Hindu Mythology</a></li>
            <li><a className={link} href={LINKS.heritage}>Heritage</a></li>
            <li><a className={link} href={LINKS.culture}>Culture</a></li>
            <li><Link className={link} href={LINKS.stories}>Web Stories</Link></li>
          </ul>
        </nav>
        <nav aria-label="Resources">
          <h2 className={title}>Resources</h2>
          <ul className="mt-3">
            <li><Link className={link} href={LINKS.news}>News</Link></li>
            <li><Link className={link} href={LINKS.videos}>Videos</Link></li>
            <li><Link className={link} href={LINKS.contact}>Contact Us</Link></li>
            <li><Link className={link} href={LINKS.privacyPolicy}>Privacy Policy</Link></li>
          </ul>
        </nav>
        <nav aria-label="Follow us">
          <h2 className={title}>Follow Us On:</h2>
          <ul className="-ml-2.5 mt-3 flex items-center">
            <li><a className={social} href={LINKS.facebook} aria-label="Beyond Zasya on Facebook"><FacebookIcon className="size-6" /></a></li>
            <li><a className={social} href={LINKS.instagram} aria-label="Beyond Zasya on Instagram"><InstagramIcon className="size-6" /></a></li>
            <li><a className={social} href={LINKS.youtube} aria-label="Beyond Zasya on YouTube"><YouTubeIcon className="size-6" /></a></li>
          </ul>
        </nav>
      </Container>
      <div className="border-t border-white/15">
        <Container className="py-5 text-center text-xs text-white">
          Copyright © 2026 Beyond Zasya - All rights reserved
        </Container>
      </div>
    </footer>
  );
}
