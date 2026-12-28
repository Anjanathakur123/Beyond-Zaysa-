import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { CATEGORY_COPY } from "@/lib/category-copy";
import { CATEGORY_PAGE_COPY } from "@/lib/page-copy";
import type { Post } from "@/lib/wordpress";
import { statesPreviewAllowed } from "@/lib/states-preview";
import { EMPTY_COPY, HUB } from "@/lib/state-copy";
import { ListenBar, NO_VOICE } from "../../_components/ListenBar";
import { MoreList } from "../../_components/MoreList";
import { NewsletterForm } from "../../_components/NewsletterForm";
import { Container } from "../../_components/SectionHeading";
import {
  ArticleGridSkeleton,
  MoreListSkeleton,
  NewsListSkeleton,
  VratListSkeleton,
  Bone,
} from "../../_components/Skeletons";
import { StateEmpty, StateError } from "../../_components/StateViews";
import type { Lang } from "@/lib/english-path";
import { getLang } from "@/lib/lang";
import { DelayDemo } from "./DelayDemo";

export const metadata: Metadata = {
  title: "States preview (QA)",
  robots: { index: false, follow: false },
};

/**
 * QA page for T-29850: the real state components with fixture data, no WordPress and no Brevo. Only local, Vercel
 * preview hosts or STATES_PREVIEW=1 see it (lib/states-preview.ts); proxy.ts answers a real 404 elsewhere, and the
 * check here is the second lock.
 */
export default function StatesPreviewPage() {
  return (
    <main id="main" className="flex-1 bg-hz-page">
      <Suspense fallback={null}>
        <Gate />
      </Suspense>
    </main>
  );
}

async function Gate() {
  const host = (await headers()).get("host");
  if (!statesPreviewAllowed(host)) notFound();
  return <Sections lang={await getLang()} />;
}

function Section({ id, ac, title, note, children }: { id: string; ac: string; title: string; note?: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="border-b border-hz-rule py-8 md:py-12">
      <Container className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <p className="m-0 text-sm font-bold uppercase tracking-wide text-hz-link">{ac}</p>
          <h2 id={`${id}-h`} className="m-0 font-hz-display text-2xl font-normal text-bz-brown md:text-[30px]">
            {title}
          </h2>
          {note && <p className="m-0 text-[15px] text-hz-body">{note}</p>}
        </div>
        {children}
      </Container>
    </section>
  );
}

function Case({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className="m-0 text-sm font-semibold text-hz-caption">{label}</p>
      <div className="min-w-0 rounded-2xl border border-hz-rule bg-white px-4">{children}</div>
    </div>
  );
}

const POST = (id: number, title: string): Post => ({
  id,
  title,
  excerpt: "",
  link: `https://beyondzasya.com/states-preview/${id}/`,
  date: "2026-01-01T00:00:00",
  category: null,
  image: null,
});

function Sections({ lang }: { lang: Lang }) {
  const mythology = CATEGORY_COPY[lang].mythology.title;
  return (
    <>
      <section className="border-b border-hz-rule bg-hz-band">
        <Container className="flex flex-col gap-2 py-8 md:py-12">
          <p className="m-0 text-sm font-bold uppercase tracking-wide text-hz-link">QA only / T-29850</p>
          <h1 className="m-0 font-hz-display text-3xl font-normal text-bz-brown md:text-4xl">States preview (स्थिति पूर्वावलोकन)</h1>
          <p className="m-0 max-w-[680px] text-base leading-[1.6] text-hz-body">
            Real components, fixture data. No WordPress, no Brevo. Hidden on the production domain.
          </p>
        </Container>
      </section>

      <Section id="ac1" ac="AC1" title="लोडिंग स्केलेटन (Loading skeleton)" note="Shown at once here. Page frames add a 300ms fade-in delay; the replay below shows it.">
        <div className="grid gap-6 lg:grid-cols-2">
          <Case label="Article cards (ArticleGridSkeleton)">
            <div className="py-4">
              <ArticleGridSkeleton count={3} grid="grid grid-cols-1 gap-6 sm:grid-cols-3" />
            </div>
          </Case>
          <Case label="Vrat list (VratListSkeleton)">
            <div className="py-4">
              <VratListSkeleton lang={lang} />
            </div>
          </Case>
          <Case label="News (NewsListSkeleton)">
            <div className="py-4">
              <NewsListSkeleton lang={lang} />
            </div>
          </Case>
          <Case label="More list (MoreListSkeleton)">
            <MoreListSkeleton lang={lang} />
          </Case>
          <Case label="Single bone (#EADFCB)">
            <div className="py-4">
              <Bone className="h-10 w-full" />
            </div>
          </Case>
        </div>
        <h3 className="m-0 mt-4 text-lg font-bold text-hz-ink">300ms देरी का डेमो (delay demo)</h3>
        <DelayDemo lang={lang} />
      </Section>

      <Section id="ac2" ac="AC2 + AC4" title="खाली सूची (Empty list)" note="Hindi message plus a link back to the hub. Same props as each real page. AC4: an empty answer shows this, a failed one shows the error below.">
        <div className="grid gap-6 lg:grid-cols-2">
          <Case label="Category list">
            <StateEmpty lang={lang} message={EMPTY_COPY[lang].category} hub={{ href: "/hindu-mythology/", label: CATEGORY_PAGE_COPY[lang].backTo(mythology) }} />
          </Case>
          <Case label="Vrat archive">
            <StateEmpty lang={lang} message={EMPTY_COPY[lang].vrat} hub={HUB[lang].vratKatha} />
          </Case>
          <Case label="News">
            <StateEmpty lang={lang} message={EMPTY_COPY[lang].news} hub={HUB[lang].home} />
          </Case>
          <Case label="Author list">
            <StateEmpty lang={lang} message={EMPTY_COPY[lang].author} hub={HUB[lang].explore} />
          </Case>
          <Case label="Web stories">
            <StateEmpty lang={lang} message={EMPTY_COPY[lang].stories} hub={HUB[lang].home} />
          </Case>
          <Case label="Videos">
            <StateEmpty lang={lang} message={EMPTY_COPY[lang].videos} hub={HUB[lang].home} />
          </Case>
          <Case label="Explore">
            <StateEmpty lang={lang} message={EMPTY_COPY[lang].explore} hub={HUB[lang].home} />
          </Case>
          <Case label="Search">
            <StateEmpty lang={lang} message={EMPTY_COPY[lang].search("उदाहरण")} hub={HUB[lang].explore} />
          </Case>
        </div>
        <Case label="More list band (MoreList, compact)">
          <MoreList lang={lang} heading="और कथाएँ" allHref="/vrat-katha/" total={0} posts={[]} />
        </Case>
      </Section>

      <Section id="ac3" ac="AC3 + AC4" title="लोड विफल (Failed load)" note="Hindi error message and the retry button (it re-renders this route). AC4: a failed load shows this, never the empty state.">
        <div className="grid gap-6 lg:grid-cols-2">
          <Case label="Full (list page)">
            <StateError lang={lang} />
          </Case>
          <Case label="More list band, failed">
            <MoreList lang={lang} heading="और कथाएँ" allHref="/vrat-katha/" total={0} posts={[]} failed />
          </Case>
        </div>
        <Case label="More list band with items (for contrast)">
          <MoreList lang={lang} heading="और कथाएँ" allHref="/vrat-katha/" total={2} posts={[POST(1, "करवा चौथ व्रत कथा"), POST(2, "एकादशी व्रत कथा")]} />
        </Case>
      </Section>

      <Section id="ac5-invalid" ac="AC5" title="न्यूज़लेटर: अमान्य ईमेल (Invalid)" note="NewsletterForm started in a forced state; no server action runs.">
        <Case label="Invalid email">
          <div className="flex py-4">
            <NewsletterForm lang={lang} previewState={{ status: "invalid", email: "naam@example" }} />
          </div>
        </Case>
        <Case label="Invalid, mistyped domain suggestion">
          <div className="flex py-4">
            <NewsletterForm lang={lang} previewState={{ status: "invalid", email: "naam@gmial.com", suggestion: "naam@gmail.com" }} />
          </div>
        </Case>
      </Section>

      <Section id="ac5-sending" ac="AC5" title="न्यूज़लेटर: भेजा जा रहा है और सफल (Sending and success)" note="Sending (button disabled, label changes) and the success message, both with and without double opt-in.">
        <div className="grid gap-6 lg:grid-cols-2">
          <Case label="Sending">
            <div className="flex py-4">
              <NewsletterForm lang={lang} previewState={{ status: "idle", email: "naam@example.com" }} previewPending />
            </div>
          </Case>
          <Case label="Success">
            <div className="flex py-4">
              <NewsletterForm lang={lang} previewState={{ status: "sent" }} />
            </div>
          </Case>
          <Case label="Success, confirmation email sent">
            <div className="flex py-4">
              <NewsletterForm lang={lang} previewState={{ status: "sent", confirm: true }} />
            </div>
          </Case>
          <Case label="Send failed (error)">
            <div className="flex py-4">
              <NewsletterForm lang={lang} previewState={{ status: "error", email: "naam@example.com" }} />
            </div>
          </Case>
        </div>
      </Section>

      <Section id="ac6" ac="AC6" title="ऑडियो उपलब्ध नहीं (Listen bar, no audio)" note="Both variants of the muted bar.">
        <div className="grid gap-6 lg:grid-cols-2">
          <Case label="available={false}: a vrat with no text">
            <div className="pb-4">
              <ListenBar targetId="preview-no-text" title="करवा चौथ व्रत कथा" available={false} />
            </div>
          </Case>
          <Case label="No Hindi voice on this device">
            <div className="pb-4">
              <ListenBar targetId="preview-no-voice" title="करवा चौथ व्रत कथा" previewUnavailable={NO_VOICE} />
            </div>
          </Case>
        </div>
      </Section>
    </>
  );
}
