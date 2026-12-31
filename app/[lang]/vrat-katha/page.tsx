import type { Metadata } from "next";
import { pageMetadata, wpLink } from "@/lib/seo";
import { JsonLd } from "../../_components/JsonLd";
import { pageJsonLd } from "@/lib/json-ld";
import Link from "next/link";
import { connection } from "next/server";
import { ARTICLE_COPY } from "@/lib/article-copy";
import { localHref, type Lang } from "@/lib/english-path";
import { cardsFor } from "@/lib/english-cards";
import { rewriteInternalLinks, siteHref } from "@/lib/routes";
import { sanitizeWpHtml } from "@/lib/sanitize";
import { EMPTY_COPY, HUB } from "@/lib/state-copy";
import { hindiLang } from "@/lib/text-lang";
import { cleanVratTitle, getAllVratKathas, getVratSearchEntries } from "@/lib/vrat";
import { VRAT_COPY, VRAT_PAGE_COPY } from "@/lib/vrat-copy";
import { PanchangBand } from "../../_components/home/HomeSections";
import { VratSearch } from "../../_components/VratSearch";
import { IntroToggle } from "../../_components/IntroToggle";
import { Container } from "../../_components/SectionHeading";
import { Newsletter } from "../../_components/Newsletter";
import { Suspense } from "react";
import { VratKathaPageSkeleton } from "../../_components/PageSkeleton";
import { StateEmpty, StateError } from "../../_components/StateViews";
import { getLang } from "@/lib/lang";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return pageMetadata(lang, "/vrat-katha/", { hi: VRAT_PAGE_COPY.hi.hub, en: VRAT_PAGE_COPY.en.hub });
}

const sectionTitle = "m-0 font-hz-display text-[26px] font-normal leading-[1.3] text-bz-brown md:text-[32px]";
const prose =
  "[&_.bz-intro]:text-[18px]! [&_.bz-intro]:leading-[1.85]! [&_.bz-intro]:text-hz-ink! [&_a]:text-hz-link! [&_a]:underline [&_h2]:mb-2 [&_h2]:mt-5 [&_h2]:font-hz-display [&_h2]:text-[22px] [&_h2]:font-normal [&_h2]:leading-[1.35] [&_h2]:text-bz-brown";

async function VratSearchLoader({ lang }: { lang: Lang }) {
  const res = await getVratSearchEntries(lang);
  if (res.ok) return <VratSearch lang={lang} items={res.data} />;
  // Request-time only: keeps a failed fetch out of the prerendered static shell.
  await connection();
  return <VratSearch lang={lang} items={[]} failed />;
}

async function VratCategories({ lang }: { lang: Lang }) {
  const copy = VRAT_PAGE_COPY[lang].hub;
  const cats = await getAllVratKathas();
  const allFailed = cats.every((c) => c.failed);
  // Request-time only: keeps a failed fetch out of the prerendered static shell.
  if (cats.some((c) => c.failed)) await connection();
  const shown = await Promise.all(cats.map((c) => cardsFor(c.posts.slice(0, 3), lang)));
  return (
    <Container className="flex flex-col gap-6 py-8 md:py-14">
      <h2 className={sectionTitle}>{copy.allVrats}</h2>
      {allFailed && <StateError lang={lang} />}
      {!allFailed && (
      <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {cats.map(({ route, posts, total, failed }, i) => {
          const label = VRAT_COPY[lang][route.path];
          return (
            <li key={route.path} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-hz-rule bg-white">
              <Link
                href={localHref(`/${route.path}/`, lang)}
                className="group flex items-baseline justify-between gap-3 px-5 pb-3 pt-5 active:scale-[0.98] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong"
              >
                <h3 className="m-0 font-hz-display text-2xl font-normal leading-[1.3] text-bz-brown group-hover:text-hz-link">{label.hubName}</h3>
                {total > 0 && <span className="whitespace-nowrap text-sm font-bold text-hz-link">{copy.kathaCount(total)}</span>}
              </Link>
              {failed && <StateError lang={lang} compact className="border-t border-hz-rule px-5" />}
              {!failed && posts.length === 0 && (
                <StateEmpty lang={lang} compact message={EMPTY_COPY[lang].vrat} hub={{ href: `/${route.path}`, label: HUB[lang].vratKatha.label }} className="border-t border-hz-rule px-5" />
              )}
              {shown[i].map((p) => (
                <a
                  key={p.id}
                  href={siteHref(p.link, lang)}
                  lang={hindiLang(p.title, lang)}
                  className="flex min-h-12 items-center border-t border-hz-rule px-5 py-2 text-[17px] leading-snug text-hz-ink hover:bg-hz-band hover:text-hz-link motion-safe:transition-colors motion-safe:duration-150 motion-safe:ease-out-strong"
                >
                  {cleanVratTitle(p.title)}
                </a>
              ))}
              <Link
                href={localHref(`/${route.path}/`, lang)}
                className="flex min-h-12 items-center border-t border-hz-rule px-5 text-[15px] font-bold text-hz-link hover:bg-hz-band motion-safe:transition-colors motion-safe:duration-150 motion-safe:ease-out-strong"
              >
                {copy.allOf(label.hubShort)}
              </Link>
            </li>
          );
        })}
      </ul>
      )}
    </Container>
  );
}

function VratKathaPageContent({ lang }: { lang: Lang }) {
  const copy = VRAT_PAGE_COPY[lang].hub;
  const words = ARTICLE_COPY[lang];
  return (
    <main id="main" className="flex-1 bg-hz-page font-hz-text text-hz-ink">
      <section className="border-b border-hz-rule bg-hz-band">
        <Container className="flex flex-wrap items-end justify-between gap-6 py-6 md:py-10">
          <div className="flex min-w-0 flex-[2_1_420px] flex-col gap-2.5">
            <nav aria-label={words.breadcrumb} className="flex flex-wrap gap-2 text-[14px] text-hz-caption">
              <Link href={localHref("/", lang)} className="hover:text-hz-link">
                {words.home}
              </Link>
              <span aria-hidden>/</span>
              <span>{copy.name}</span>
            </nav>
            <h1 className="m-0 font-hz-display text-[32px] font-normal leading-[1.2] text-bz-brown md:text-[44px]">{copy.name}</h1>
            <p className="m-0 max-w-[680px] text-[17px] leading-[1.65] text-hz-body">{copy.tagline}</p>
          </div>
          <VratSearchLoader lang={lang} />
        </Container>
      </section>

      <div className="pt-6 md:pt-10">
          <PanchangBand lang={lang} showAllLink={false} />
      </div>

      <VratCategories lang={lang} />

      <section className="border-t border-hz-rule">
        <Container className={`flex flex-col gap-3.5 py-8 md:py-14 ${prose}`}>
          <h2 className={sectionTitle}>{copy.introHeading}</h2>
          <div className="bz-intro text-hz-ink" dangerouslySetInnerHTML={{ __html: sanitizeWpHtml(rewriteInternalLinks(copy.intro, lang)) }} />
          <h2 className={`${sectionTitle} mt-4`}>{copy.diffHeading}</h2>
          <IntroToggle intro={sanitizeWpHtml(rewriteInternalLinks(copy.diffIntro, lang))} more={sanitizeWpHtml(rewriteInternalLinks(copy.diffMore, lang))} lang={lang} />
        </Container>
      </section>
      <Newsletter />
    </main>
  );
}

/** One page-level Suspense boundary: the vrat-katha skeleton shows until the search data and the category cards are all ready, then the whole page appears at once. */
export default async function VratKathaPage() {
  const lang = await getLang();
  return (
    <Suspense fallback={<VratKathaPageSkeleton lang={lang} />}>
      <VratKathaPageContent lang={lang} />
      <JsonLd wpUrl={wpLink("/vrat-katha/")} english={pageJsonLd({ type: "CollectionPage", path: "/vrat-katha/", name: VRAT_PAGE_COPY.en.hub.name, description: VRAT_PAGE_COPY.en.hub.description })} />
    </Suspense>
  );
}
