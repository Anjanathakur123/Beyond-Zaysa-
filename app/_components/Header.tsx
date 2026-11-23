import Image from "next/image";
import Link from "next/link";
import { LINKS } from "./links";
import { SiteNav } from "./SiteNav";
import { Container } from "./SectionHeading";

export function Header() {
  return (
    <header className="relative z-30 bg-bz-brown py-4">
      <Container className="flex items-center justify-between">
        <Link href={LINKS.home} translate="no" className="notranslate shrink-0 rounded-md" aria-label="Beyond Zasya home">
          <Image
            src="/images/site/logo.webp"
            alt="Beyond Zasya"
            width={131}
            height={40}
            priority
            className="h-10 w-auto"
          />
        </Link>
        <SiteNav />
      </Container>
    </header>
  );
}
