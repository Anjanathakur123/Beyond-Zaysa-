import type { Metadata } from "next";
import { pageMetadata, wpLink } from "@/lib/seo";
import { ARTICLE_COPY } from "@/lib/article-copy";
import { localHref, type Lang } from "@/lib/english-path";
import { getLang } from "@/lib/lang";
import { PRIVACY_PAGE_COPY } from "@/lib/page-copy";
import { JsonLd } from "../../_components/JsonLd";
import { pageJsonLd } from "@/lib/json-ld";
import Link from "next/link";
import { LINKS } from "../../_components/links";
import { Newsletter } from "../../_components/Newsletter";
import { PRIVACY, type Block, type Inline } from "./content";
import { TocDesktop, TocMobile } from "../../_components/Toc";

/** WordPress serves this page under /home-page/; the public URL is /privacy-policy/ (pageMetadata sets the canonical to it). */
export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(
    await getLang(),
    LINKS.privacyPolicy,
    { hi: PRIVACY_PAGE_COPY.hi.meta, en: PRIVACY_PAGE_COPY.en.meta },
    wpLink("/home-page/privacy-policy/"),
  );
}

const INLINE_LINK = "font-semibold text-hz-link underline-offset-4 hover:underline";

function renderInline(parts: Inline[], lang: Lang) {
  return parts.map((p, i) =>
    typeof p === "string" ? (
      p
    ) : (
      <Link key={i} href={localHref(p.href, lang)} className={INLINE_LINK}>
        {p.label}
      </Link>
    ),
  );
}

function renderBlock(b: Block, i: number, lang: Lang) {
  if (b.type === "h3") {
    return (
      <h3 key={i} className="m-0 mt-2 text-[21px] font-bold leading-[1.4]">
        {b.text}
      </h3>
    );
  }
  if (b.type === "ul") {
    return (
      <ul key={i} className="m-0 flex list-disc flex-col gap-1.5 pl-6">
        {b.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    );
  }
  return (
    <p key={i} className="m-0">
      {renderInline(b.text, lang)}
    </p>
  );
}

export default async function PrivacyPolicyPage() {
  const lang = await getLang();
  const { updated, intro, sections } = PRIVACY[lang];
  const copy = PRIVACY_PAGE_COPY[lang];
  const words = ARTICLE_COPY[lang];
  const toc = sections.map(({ id, title }) => ({ id, title }));
  return (
    <main id="main" className="flex-1 bg-hz-page font-hz-text text-hz-ink">
      <section className="border-b border-hz-rule bg-hz-band">
        <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-2.5 px-4 pb-6 pt-6 md:px-8 md:py-10">
          <nav aria-label={words.breadcrumb} className="flex flex-wrap gap-2 text-sm text-hz-caption">
            <Link href={localHref("/", lang)} className="hover:text-hz-link motion-safe:transition-colors motion-safe:duration-150">
              {words.home}
            </Link>
            <span aria-hidden>/</span>
            <span aria-current="page">Privacy Policy</span>
          </nav>
          <h1 className="m-0 font-hz-display text-[32px] font-normal leading-[1.2] text-bz-brown md:text-[44px]">
            Privacy Policy
          </h1>
          <p className="m-0 text-[15px] text-hz-body">
            {copy.lastUpdated} <time dateTime={updated.iso}>{updated.label}</time>
          </p>
        </div>
      </section>

      <section className="mx-auto flex w-full max-w-[1200px] flex-wrap gap-14 px-4 pb-10 pt-7 md:px-8 md:pb-[72px] md:pt-12">
        <article className="flex min-w-0 max-w-[720px] flex-[1_1_560px] flex-col gap-5 text-[18px] leading-[1.85] md:text-[19px]">
          <TocMobile items={toc} label={copy.onThisPage} lang={lang} />
          <p className="m-0">{intro}</p>
          {sections.map((s) => (
            <section key={s.id} aria-labelledby={s.id} className="flex flex-col gap-5">
              <h2
                id={s.id}
                className="m-0 mt-4 scroll-mt-6 font-hz-display text-[24px] font-normal leading-[1.3] text-bz-brown md:text-[30px]"
              >
                {s.title}
              </h2>
              {s.blocks.map((b, i) => renderBlock(b, i, lang))}
            </section>
          ))}
        </article>

        <aside aria-label={copy.onThisPage} className="hidden flex-[0_0_280px] lg:block">
          <div className="sticky top-6 flex flex-col gap-3">
            <span className="text-[13px] font-bold tracking-[0.06em] text-hz-link">{copy.onThisPage}</span>
            <nav aria-label={copy.onThisPage}>
              <TocDesktop items={toc} />
            </nav>
            {/* TODO: add a "बाकी नीतियाँ" block once a Terms of Service route exists. */}
          </div>
        </aside>
      </section>

      <Newsletter />
      <JsonLd wpUrl={wpLink("/home-page/privacy-policy/")} english={pageJsonLd({ type: "WebPage", path: LINKS.privacyPolicy, name: "Privacy Policy", description: PRIVACY_PAGE_COPY.en.meta.description })} />
    </main>
  );
}
