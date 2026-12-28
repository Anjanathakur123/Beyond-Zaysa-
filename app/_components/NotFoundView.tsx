import Link from "next/link";
import { localHref, type Lang } from "@/lib/english-path";
import { SITE_COPY } from "@/lib/site-copy";
import { MORE_BUTTON } from "./button-styles";
import { LINKS } from "./links";
import { Container } from "./SectionHeading";

/**
 * The 404 page body in the page's language. Rendered by app/[lang]/not-found.tsx and, for the URLs proxy.ts answers
 * 404 to, by the catch-all page itself at /<lang>/__404/ (a notFound() thrown by a page only reaches the HTML after
 * hydration in this Next version, while a rendered page is in the server HTML). `alsoIn` adds the same message and a home
 * link in a second language, for app/global-not-found.tsx, which can't tell the reader's language.
 */
export function NotFoundView({ lang, alsoIn }: { lang: Lang; alsoIn?: Lang }) {
  const copy = SITE_COPY[lang].notFound;
  const other = alsoIn ? SITE_COPY[alsoIn].notFound : null;
  return (
    <main id="main" className="flex-1 bg-bz-cream py-20">
      <Container className="flex flex-col items-center gap-4 text-center">
        <p className="text-base font-semibold text-bz-saffron">404</p>
        <h1 className="font-heading text-3xl font-semibold text-bz-brown">{copy.title}</h1>
        <p className="text-bz-muted">{copy.message}</p>
        {alsoIn && other && (
          <p lang={alsoIn} className="text-bz-muted">
            {other.title}. {other.message}
          </p>
        )}
        <div className="flex flex-wrap justify-center gap-3">
          <Link href={localHref(LINKS.home, lang)} className={MORE_BUTTON}>
            {copy.home}
          </Link>
          {alsoIn && other && (
            <Link href={localHref(LINKS.home, alsoIn)} lang={alsoIn} className={MORE_BUTTON}>
              {other.home}
            </Link>
          )}
        </div>
      </Container>
    </main>
  );
}
