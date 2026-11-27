import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { extractAboutText } from "@/lib/article";
import { safe } from "@/lib/safe";
import { getAllVratKathas } from "@/lib/vrat";
import {
  getAuthors,
  getPageBySlug,
  stripTags,
  type WpAuthor,
} from "@/lib/wordpress";
import { authorPath, initials } from "@/lib/authors";
import { LINKS } from "../_components/links";
import { Newsletter } from "../_components/Newsletter";
import { Skeleton } from "../_components/Skeletons";

export const metadata: Metadata = {
  title: "हमारे बारे में - BeyondZasya",
  description:
    "Beyond Zasya के बारे में: हिंदू माइथोलॉजी, मंदिर, व्रत-त्योहार और संस्कृति पर प्रमाणिक जानकारी।",
  alternates: { canonical: "/about" },
};

/** Fallback copy, identical to the live page, used only when the WordPress page cannot be fetched or parsed. */
const FALLBACK = `<p>Beyond Zasya एक आध्यात्मिक और सांस्कृतिक डिजिटल माध्यम है, जहाँ आपको हिंदू माइथोलॉजी, देवी-देवताओं की कथाएँ, मंदिरों से जुड़े रहस्य, व्रत-त्योहारों की सही विधियाँ और हमारी प्राचीन परंपराओं से जुड़ी प्रमाणिक जानकारी मिलती है।</p>
<p>इसके साथ-साथ Beyond Zasya समाज, देश और प्रदेश में हो रही गतिविधियों पर भी सजग दृष्टि रखता है। इतना ही नहीं, जहाँ संभव होता है वहाँ Zasya परिवार समाज के सहयोग और सहायता के लिए आगे आता है चाहे वह रोजगार से जुड़े प्रयास हों, पर्यावरण संरक्षण हो या लोगों की सुविधाओं के लिए डिजिटल प्लेटफ़ॉर्म का निर्माण।</p>
<p>हम प्राचीन ज्ञान और परंपराओं को गहराई से समझकर उन्हें सरल, सटीक और रोचक भाषा में प्रस्तुत करते हैं। हमारा उद्देश्य है कि आप अपनी संस्कृति, आस्था और सांस्कृतिक मूल्यों को सही तथ्यों के साथ आसानी से समझ सकें और उनसे भावनात्मक रूप से जुड़ सकें।</p>
<p>Beyond Zasya पर प्रकाशित हर लेख पूरी समझ, शोध और सत्यता के साथ तैयार किया जाता है, ताकि पाठकों को दी गई जानकारी पर पूरा भरोसा हो सके।</p>
<p>आप हमारे YouTube चैनल <a href="https://www.youtube.com/@zasyasolutions" target="_blank" rel="noopener"><b>ZASYA</b></a> से जुड़कर आध्यात्मिक और सांस्कृतिक ज्ञान की इस सुंदर यात्रा का हिस्सा बन सकते हैं।</p>`;

const FALLBACK_AUTHORS: WpAuthor[] = [
  { id: 1, name: "Anil Sharma", slug: "anil" },
  { id: 2, name: "Anjana Kumari", slug: "anjana-kumari" },
  { id: 3, name: "Jitender Kumar", slug: "jitender-kumar" },
];

const AUTHOR_SUBTITLES: Record<string, string> = {
  anil: "Founder, Zasya Solutions",
};

const VRAT_FALLBACK_DESC = "साप्ताहिक, मासिक और पर्वों की कथाएँ।";

const COLUMN = "mx-auto w-full max-w-[880px] px-4 md:px-8";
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

async function getAbout() {
  const page = await safe(getPageBySlug("about"), null);
  const html = page ? extractAboutText(page.content) : "";
  return splitAbout(html.trim() ? html : FALLBACK);
}

async function AboutLead() {
  const { lead } = await getAbout();
  return <>{lead}</>;
}

async function AboutBody() {
  const { rest } = await getAbout();
  if (!rest.trim()) return null;
  return (
    <div
      className="flex flex-col gap-6 [&_a]:text-hz-link [&_a]:underline [&_p]:m-0"
      dangerouslySetInnerHTML={{ __html: rest }}
    />
  );
}

function LeadSkeleton() {
  return (
    <span aria-hidden className="flex flex-col gap-2.5">
      <Skeleton as="span" className="h-6 w-full bg-hz-rule/60" />
      <Skeleton as="span" className="h-6 w-4/5 bg-hz-rule/60" />
    </span>
  );
}

function BodySkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-6">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex flex-col gap-2.5">
          <Skeleton className="h-5 w-full bg-hz-band" />
          <Skeleton className="h-5 w-full bg-hz-band" />
          <Skeleton className="h-5 w-2/3 bg-hz-band" />
        </div>
      ))}
    </div>
  );
}

type TopicCard = { title: string; href: string; desc: string };

const STATIC_TOPICS: TopicCard[] = [
  {
    title: "माइथोलॉजी",
    href: LINKS.mythology,
    desc: "मंदिर, कहानियाँ और देवी-देवता।",
  },
  { title: "हैरिटेज", href: LINKS.heritage, desc: "पवित्र स्थल, लेजेंड्स और पुस्तकें।" },
  { title: "कल्चर", href: LINKS.culture, desc: "त्योहार, प्रतीक और रीति-रिवाज।" },
];

function TopicLinks({ vratDesc }: { vratDesc: string }) {
  const cards: TopicCard[] = [
    ...STATIC_TOPICS,
    { title: "व्रत कथा", href: LINKS.vratKatha, desc: vratDesc },
  ];
  return (
    <div className={`${GRID} text-base leading-[1.6]`}>
      {cards.map((c) => (
        <Link
          key={c.href}
          href={c.href}
          className="flex flex-col gap-1 rounded-2xl border border-hz-rule bg-white p-5 active:scale-[0.97] motion-safe:transition-[scale,background-color,border-color] motion-safe:duration-150 motion-safe:ease-out-strong [@media(hover:hover)]:hover:border-hz-rule-strong [@media(hover:hover)]:hover:bg-hz-band"
        >
          <span className="text-xl font-bold text-bz-brown">{c.title}</span>
          <span className="text-hz-body">{c.desc}</span>
        </Link>
      ))}
    </div>
  );
}

async function Topics() {
  const kathas = await safe(getAllVratKathas(), []);
  const total = kathas.reduce((n, k) => n + k.total, 0);
  return (
    <TopicLinks
      vratDesc={
        total > 0 ? `${total} कथाएँ, विधि और महत्व के साथ।` : VRAT_FALLBACK_DESC
      }
    />
  );
}

function TopicsSkeleton() {
  return (
    <div className={GRID} aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-[98px] rounded-2xl bg-hz-band" />
      ))}
    </div>
  );
}

async function Authors() {
  const fetched = await safe(getAuthors(), []);
  const authors = fetched.length > 0 ? fetched : FALLBACK_AUTHORS;
  return (
    <ul className={`${GRID} m-0 list-none p-0 text-base leading-normal`}>
      {authors.map((a) => (
        <li key={a.id}>
          <Link
            href={authorPath(a.slug)}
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

function AuthorsSkeleton() {
  return (
    <div className={GRID} aria-hidden>
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center gap-3.5 py-3">
          <Skeleton className="size-14 shrink-0 rounded-full bg-hz-band" />
          <Skeleton className="h-5 w-32 bg-hz-band" />
        </div>
      ))}
    </div>
  );
}

export default function AboutPage() {
  return (
    <main id="main" className="flex-1 bg-hz-page font-hz-text text-hz-ink">
      <section className="border-b border-hz-rule bg-hz-band">
        <div className={`${COLUMN} flex flex-col gap-4 pb-7 pt-6 md:py-12`}>
          <nav
            aria-label="ब्रेडक्रम्ब"
            className="flex gap-2 text-sm text-hz-caption"
          >
            <Link
              href="/"
              className="hover:text-hz-link motion-safe:transition-colors motion-safe:duration-150"
            >
              होम
            </Link>
            <span aria-hidden>/</span>
            <span aria-current="page">हमारे बारे में</span>
          </nav>
          <h1 className="m-0 font-hz-display text-[32px] font-normal leading-[1.2] text-bz-brown md:text-[46px]">
            हमारे बारे में
          </h1>
          <p className="m-0 font-hz-display text-xl leading-[1.6] text-hz-ink md:text-2xl">
            <Suspense fallback={<LeadSkeleton />}>
              <AboutLead />
            </Suspense>
          </p>
        </div>
      </section>

      <section
        className={`${COLUMN} flex flex-col gap-6 pb-10 pt-7 text-lg leading-[1.85] md:pb-[72px] md:pt-12 md:text-[19px]`}
      >
        <Suspense fallback={<BodySkeleton />}>
          <AboutBody />
        </Suspense>

        <h2 className={`mt-4 ${H2}`}>हम क्या लिखते हैं</h2>
        <Suspense fallback={<TopicsSkeleton />}>
          <Topics />
        </Suspense>

        <h2 className={`mt-4 ${H2}`}>लेखक</h2>
        <Suspense fallback={<AuthorsSkeleton />}>
          <Authors />
        </Suspense>

        <h2 className={`mt-4 ${H2}`}>संपर्क</h2>
        <div className="flex flex-wrap gap-x-12 gap-y-6 text-[17px] leading-[1.65]">
          <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-1">
            <span className="text-[13px] font-bold tracking-[0.06em] text-hz-link">
              पता
            </span>
            <address className="not-italic">
              Zasya Solutions, 1st Floor Hall No. 102, STPI Building, SDA
              Complex, Kasumpti, Shimla, Himachal Pradesh 171009
            </address>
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
              ZASYA चैनल
            </a>
          </div>
        </div>
      </section>

      <Newsletter />
    </main>
  );
}
