import type { Lang } from "@/lib/english-path";
import { CATEGORY_PAGE_COPY } from "@/lib/page-copy";
import { Container } from "./SectionHeading";
import { sanitizeWpHtml } from "@/lib/sanitize";
import { IntroToggle } from "./IntroToggle";

/** Cream "परिचय" / "Introduction" card with the owner's intro copy (shared by the hub and listing pages). */
export function IntroCard({ intro, more, lang }: { intro: string; more: string; lang: Lang }) {
  return (
    <Container className="pb-10 md:pb-16">
      <section aria-labelledby="intro-title" className="rounded-[20px] border border-hz-rule bg-hz-band p-5 md:p-8">
        <h2 id="intro-title" className="pb-3 font-hz-display text-[26px] font-normal text-bz-brown md:text-[32px]">
          {CATEGORY_PAGE_COPY[lang].intro}
        </h2>
        <IntroToggle intro={sanitizeWpHtml(intro)} more={sanitizeWpHtml(more)} lang={lang} />
      </section>
    </Container>
  );
}
