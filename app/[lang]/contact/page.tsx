import type { Metadata } from "next";
import { pageMetadata, wpLink } from "@/lib/seo";
import { ARTICLE_COPY } from "@/lib/article-copy";
import { localHref } from "@/lib/english-path";
import { getLang } from "@/lib/lang";
import { CONTACT_COPY } from "@/lib/page-copy";
import { JsonLd } from "../../_components/JsonLd";
import { pageJsonLd } from "@/lib/json-ld";
import Link from "next/link";
import { LINKS } from "../../_components/links";
import { Newsletter } from "../../_components/Newsletter";
import { ContactForm } from "./ContactForm";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await getLang(), LINKS.contact, { hi: CONTACT_COPY.hi.meta, en: CONTACT_COPY.en.meta });
}

const LABEL = "text-[13px] font-bold tracking-[0.06em] text-hz-link";
const SOCIAL = [
  { label: "Instagram", href: LINKS.instagram },
  { label: "Facebook", href: LINKS.facebook },
  { label: "YouTube", href: LINKS.youtube },
];

export default async function ContactPage() {
  const lang = await getLang();
  const copy = CONTACT_COPY[lang];
  const words = ARTICLE_COPY[lang];
  return (
    <main id="main" className="flex-1 bg-hz-page font-hz-text text-hz-ink">
      <section className="border-b border-hz-rule bg-hz-band">
        <div className="mx-auto flex w-full max-w-[1332px] flex-col gap-2.5 px-4 pb-7 pt-6 md:py-12">
          <nav aria-label={words.breadcrumb} className="flex flex-wrap gap-2 text-sm text-hz-caption">
            <Link href={localHref("/", lang)} className="hover:text-hz-link motion-safe:transition-colors motion-safe:duration-150">
              {words.home}
            </Link>
            <span aria-hidden>/</span>
            <span aria-current="page">{copy.name}</span>
          </nav>
          <h1 className="m-0 font-hz-display text-[32px] font-normal leading-[1.2] text-bz-brown md:text-[44px]">
            {copy.heading}
          </h1>
          <p className="m-0 text-[17px] leading-[1.65] text-hz-body">
            {copy.tagline}
          </p>
        </div>
      </section>

      <section className="mx-auto flex w-full max-w-[1332px] flex-wrap gap-x-16 gap-y-12 px-4 pb-10 pt-7 md:pb-[72px] md:pt-12">
        <div className="min-w-0 flex-[3_1_480px]">
          <ContactForm lang={lang} />
        </div>

        <aside
          aria-label={copy.infoLabel}
          className="flex min-w-0 flex-[2_1_300px] flex-col gap-7 text-[17px] leading-[1.65]"
        >
          {/* TODO: add an ईमेल row once the public contact address is confirmed. */}
          <div className="flex flex-col gap-1">
            <span className={LABEL}>{copy.address}</span>
            <address className="not-italic">
              Zasya Solutions, 1st Floor Hall No. 102, STPI Building, SDA Complex, Kasumpti, Shimla,
              Himachal Pradesh 171009
            </address>
          </div>
          <div className="flex flex-col gap-1">
            <span className={LABEL}>{copy.social}</span>
            <div className="flex flex-wrap gap-x-5 gap-y-1">
              {SOCIAL.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener"
                  className="py-[9px] font-semibold text-hz-link underline-offset-4 hover:underline"
                >
                  {s.label}
                </a>
              ))}
            </div>
          </div>
        </aside>
      </section>

      <Newsletter />
      <JsonLd wpUrl={wpLink(LINKS.contact)} english={pageJsonLd({ type: "ContactPage", path: LINKS.contact, name: CONTACT_COPY.en.name, description: CONTACT_COPY.en.meta.description })} />
    </main>
  );
}
