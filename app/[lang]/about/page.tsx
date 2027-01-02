import type { Metadata } from "next";
import Link from "next/link";
import { extractAboutText } from "@/lib/article";
import { ARTICLE_COPY } from "@/lib/article-copy";
import { localHref, type Lang } from "@/lib/english-path";
import { safe } from "@/lib/safe";
import { sanitizeWpHtml } from "@/lib/sanitize";
import { getAllVratKathas } from "@/lib/vrat";
import {
  getAuthors,
  getPageBySlug,
  stripTags,
  type WpAuthor,
} from "@/lib/wordpress";
import { pageMetadata, wpLink } from "@/lib/seo";
import { ABOUT_COPY } from "./content";
import { JsonLd } from "../../_components/JsonLd";
import { pageJsonLd } from "@/lib/json-ld";
import { authorPath, initials } from "@/lib/authors";
import { CONTACT_EMAIL, LINKS } from "../../_components/links";
import { Newsletter } from "../../_components/Newsletter";
import { Suspense } from "react";
import { PageSkeleton } from "../../_components/PageSkeleton";
import { getLang } from "@/lib/lang";

export async function generateMetadata(): Promise<Metadata> {
  const head = (lang: Lang) => ({ title: { absolute: ABOUT_COPY[lang].title }, description: ABOUT_COPY[lang].description });
  return pageMetadata(await getLang(), "/about/", { hi: { ...head("hi"), ownDescription: true }, en: head("en") });
}

const FALLBACK_AUTHORS: WpAuthor[] = [
  { id: 1, name: "Anil Sharma", slug: "anil" },
  { id: 2, name: "Anjana Kumari", slug: "anjana-kumari" },
  { id: 3, name: "Jitender Kumar", slug: "jitender-kumar" },
];

const AUTHOR_SUBTITLES: Record<string, string> = {
  anil: "Founder, Zasya Solutions",
};

/** Same width as the header and footer (`Container`: 1332px, 16px sides). */
const COLUMN = "mx-auto w-full max-w-[1332px] px-4";
const H2 =
  "m-0 font-hz-display text-2xl font-normal leading-[1.3] text-bz-brown md:text-[30px]";
const GRID =
  "grid grid-cols-[repeat(auto-fit,minmax(min(240px,100%),1fr))] gap-4";

/** Split the about HTML into the first paragraph (plain text) and the remaining HTML. */
function splitAbout(html: string): { lead: string; rest: string } {
  const m = /<p\b[^>]*>([\s\S]*?)<\/p>/i.exec(html);
  if (!m) return { lead: "", rest: html };
  return {
    lead: stripTags(m[1]),
    rest: (html.slice(0, m.index) + html.slice(m.index + m[0].length)).trim(),
  };
}

/** The About body: the WordPress page in Hindi (the page's own copy when it can't be fetched), the English copy in English. */
async function getAbout(lang: Lang) {
  const fallback = ABOUT_COPY[lang].body;
  if (lang === "en") return splitAbout(fallback);
  const page = await safe(getPageBySlug("about"), null);
  const html = page ? extractAboutText(page.content) : "";
  return splitAbout(html.trim() ? html : fallback);
}

async function AboutLead({ lang }: { lang: Lang }) {
  const { lead } = await getAbout(lang);
  return <>{lead}</>;
}

async function AboutBody({ lang }: { lang: Lang }) {
  const { rest } = await getAbout(lang);
  if (!rest.trim()) return null;
  return (
    <div
      className="flex flex-col gap-6 [&_a]:text-hz-link [&_a]:underline [&_p]:m-0"
      dangerouslySetInnerHTML={{ __html: sanitizeWpHtml(rest) }}
    />
  );
}

type TopicCard = { title: string; href: string; desc: string };

function TopicLinks({ vratDesc, lang }: { vratDesc: string; lang: Lang }) {
  const copy = ABOUT_COPY[lang];
  const cards: TopicCard[] = [
    { title: copy.topics.mythology, href: LINKS.mythology, desc: copy.topicDesc.mythology },
    { title: copy.topics.heritage, href: LINKS.heritage, desc: copy.topicDesc.heritage },
    { title: copy.topics.culture, href: LINKS.culture, desc: copy.topicDesc.culture },
    { title: copy.topics.vrat, href: LINKS.vratKatha, desc: vratDesc },
  ];
  return (
    <div className="grid grid-cols-1 gap-4 text-base leading-[1.6] sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((c) => (
        <Link
          key={c.href}
          href={localHref(c.href, lang)}
          className="flex flex-col gap-1 rounded-2xl border border-hz-rule bg-white p-5 active:scale-[0.97] motion-safe:transition-[scale,background-color,border-color] motion-safe:duration-150 motion-safe:ease-out-strong [@media(hover:hover)]:hover:border-hz-rule-strong [@media(hover:hover)]:hover:bg-hz-band"
        >
          <span className="text-xl font-bold text-bz-brown">{c.title}</span>
          <span className="text-hz-body">{c.desc}</span>
        </Link>
      ))}
    </div>
  );
}

async function Topics({ lang }: { lang: Lang }) {
  const kathas = await safe(getAllVratKathas(), []);
  const total = kathas.reduce((n, k) => n + k.total, 0);
  const copy = ABOUT_COPY[lang];
  return <TopicLinks lang={lang} vratDesc={total > 0 ? copy.vratDesc(total) : copy.vratFallbackDesc} />;
}

async function Authors({ lang }: { lang: Lang }) {
  const fetched = await safe(getAuthors(), []);
  const authors = fetched.length > 0 ? fetched : FALLBACK_AUTHORS;
  return (
    <ul className={`${GRID} m-0 list-none p-0 text-base leading-normal`}>
      {authors.map((a) => (
        <li key={a.id}>
          <Link
            href={localHref(authorPath(a.slug), lang)}
            className="group flex items-center gap-3.5 rounded-xl py-3 active:scale-[0.98] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong"
          >
            <span
              aria-hidden
              className="flex size-14 shrink-0 items-center justify-center rounded-full bg-bz-brown text-xl font-bold text-bz-saffron"
            >
              {initials(a.name)}
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="text-lg font-bold text-hz-ink group-hover:text-hz-link motion-safe:transition-colors">
                {a.name}
              </span>
              {AUTHOR_SUBTITLES[a.slug] && (
                <span className="text-hz-body">{AUTHOR_SUBTITLES[a.slug]}</span>
              )}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function AboutPageContent({ lang }: { lang: Lang }) {
  const copy = ABOUT_COPY[lang];
  const words = ARTICLE_COPY[lang];
  return (
    <main id="main" className="flex-1 bg-hz-page font-hz-text text-hz-ink">
      <section className="border-b border-hz-rule bg-hz-band">
        <div className={`${COLUMN} flex flex-col gap-4 pb-7 pt-6 md:py-12`}>
          <nav
            aria-label={words.breadcrumb}
            className="flex gap-2 text-sm text-hz-caption"
          >
            <Link
              href={localHref("/", lang)}
              className="hover:text-hz-link motion-safe:transition-colors motion-safe:duration-150"
            >
              {words.home}
            </Link>
            <span aria-hidden>/</span>
            <span aria-current="page">{copy.heading}</span>
          </nav>
          <h1 className="m-0 font-hz-display text-[32px] font-normal leading-[1.2] text-bz-brown md:text-[46px]">
            {copy.heading}
          </h1>
          <p className="m-0 font-hz-display text-xl leading-[1.6] text-hz-ink md:text-2xl">
              <AboutLead lang={lang} />
          </p>
        </div>
      </section>

      <section
        className={`${COLUMN} flex flex-col gap-6 pb-10 pt-7 text-lg leading-[1.85] md:pb-[72px] md:pt-12 md:text-[19px]`}
      >
          <AboutBody lang={lang} />

        <h2 className={`mt-4 ${H2}`}>{copy.topicsHeading}</h2>
          <Topics lang={lang} />

        <h2 className={`mt-4 ${H2}`}>{copy.authorsHeading}</h2>
          <Authors lang={lang} />

        <h2 className={`mt-4 ${H2}`}>{copy.contactHeading}</h2>
        <div className="flex flex-wrap gap-x-12 gap-y-6 text-[17px] leading-[1.65]">
          <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-1">
            <span className="text-[13px] font-bold tracking-[0.06em] text-hz-link">
              {copy.address}
            </span>
            <address className="not-italic">
              Zasya Solutions, 1st Floor Hall No. 102, STPI Building, SDA
              Complex, Kasumpti, Shimla, Himachal Pradesh 171009
            </address>
          </div>
          <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-1">
            <span className="text-[13px] font-bold tracking-[0.06em] text-hz-link">
              {copy.email}
            </span>
            {CONTACT_EMAIL ? (
              <a href={`mailto:${CONTACT_EMAIL}`} className="w-fit break-all text-hz-link underline">
                {CONTACT_EMAIL}
              </a>
            ) : (
              <Link href={localHref(LINKS.contact, lang)} className="w-fit text-hz-link underline">
                {copy.writeToUs}
              </Link>
            )}
          </div>
          <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-1">
            <span className="text-[13px] font-bold tracking-[0.06em] text-hz-link">
              YouTube
            </span>
            <a
              href={LINKS.youtube}
              target="_blank"
              rel="noopener"
              className="w-fit text-hz-link underline"
            >
              {copy.youtubeChannel}
            </a>
          </div>
        </div>
      </section>

      <Newsletter />
    </main>
  );
}

/** The whole page appears at once: one Suspense boundary shows the full-page skeleton until every section is ready. */
export default async function AboutPage() {
  const lang = await getLang();
  return (
    <Suspense fallback={<PageSkeleton lang={lang} />}>
      <AboutPageContent lang={lang} />
      <JsonLd wpUrl={wpLink("/about/")} english={pageJsonLd({ type: "AboutPage", path: "/about/", name: ABOUT_COPY.en.heading, description: ABOUT_COPY.en.description })} />
    </Suspense>
  );
}
