import type { Metadata } from "next";
import { seoMetadata, wpLink } from "@/lib/seo";
import { JsonLd } from "../_components/JsonLd";
import Link from "next/link";
import { connection } from "next/server";
import { rewriteInternalLinks, toSitePath } from "@/lib/routes";
import { EMPTY_COPY, HUB } from "@/lib/state-copy";
import { sanitizeWpHtml } from "@/lib/sanitize";
import { cleanVratTitle, getAllVratKathas, getVratSearchEntries, VRAT_HUB_LABELS } from "@/lib/vrat";
import { PanchangBand } from "../_components/home/HomeSections";
import { VratSearch } from "../_components/VratSearch";
import { IntroToggle } from "../_components/IntroToggle";
import { Container } from "../_components/SectionHeading";
import { Newsletter } from "../_components/Newsletter";
import { Suspense } from "react";
import { VratKathaPageSkeleton } from "../_components/PageSkeleton";
import { StateEmpty, StateError } from "../_components/StateViews";

export async function generateMetadata(): Promise<Metadata> {
  return seoMetadata("/vrat-katha/", {
    title: "All Vrat Katha in Hindi | सभी हिंदू व्रत कथाएं, पूजा विधि और महत्व - Beyond Zasya",
    description:
      "Read all Hindu Vrat Katha in Hindi - Ekadashi, Somwar, Navratri, Karva Chauth, Satyanarayan & more. सभी व्रत कथाएं, उपवास विधि और धार्मिक महत्व एक जगह पढ़ें।",
  });
}

/** Live intro copy; links are the live site's own highlighted terms, rewritten to the local routes. */
const INTRO = rewriteInternalLinks(
  `<p>BeyondZasya पर <b>सभी प्रमुख हिंदू व्रत कथाएं हिंदी में</b> एक ही जगह उपलब्ध हैं – चाहे सोमवार की भगवान शिव से जुड़ी <a href="https://beyondzasya.com/vrat-katha/somwar-vratkatha/"><b>सोमवार व्रत कथा</b></a> हो, देवगुरु बृहस्पति की कृपा के लिए <a href="https://beyondzasya.com/vrat-katha/brihaspativar-vratkatha/"><b>बृहस्पतिवार व्रत कथा</b></a>, पति की लंबी उम्र के लिए <a href="https://beyondzasya.com/vrat-katha/karva-chauth-vratkatha/"><b>करवा चौथ व्रत कथा</b></a>, या भगवान विष्णु को प्रसन्न करने के लिए <a href="https://beyondzasya.com/vrat-katha/ekadashi-vrat-katha/"><b>एकादशी व्रत कथा</b></a> यहाँ सब कुछ सुविधाजनक रूप से मिलता है। इसी तरह पितरों की शांति के लिए <b>अमावस्या व्रत कथा</b>, श्रीकृष्ण के जन्मोत्सव पर <a href="https://beyondzasya.com/vrat-katha/janmashtami-vratkatha/"><b>जन्माष्टमी व्रत कथा</b></a>, माँ दुर्गा की उपासना में <b>नवरात्रि व्रत कथा</b> और घर-परिवार की सुख-समृद्धि के लिए <b>सत्यनारायण व्रत कथा</b> का पाठ किया जाता है।</p>`,
);

const DIFF_INTRO = `<p>बहुत से लोग इन दोनों को एक ही मानते हैं, लेकिन इनमें गहरा अंतर है। उपवास केवल शरीर का परहेज है यानी भोजन से दूरी। जबकि <b>व्रत</b> एक पूर्ण संकल्प है जिसमें मन, वाणी और कर्म तीनों की शुद्धि जरूरी होती है।</p>
<p><b>हिंदू व्रत कथाओं</b> में यही संदेश बार-बार मिलता है कि व्रत केवल पेट का नहीं, मन का भी होता है। इसीलिए उपवास के साथ-साथ पूजा, कथा श्रवण और आचरण की पवित्रता भी उतनी ही आवश्यक है।</p>`;

const DIFF_MORE = `<h2>व्रत में कथा सुनना क्यों जरूरी है?</h2>
<p>जब भक्त <b>व्रत कथा हिंदी में</b> सुनता या पढ़ता है, तो उस देवता की लीला और महिमा उसके मन में बस जाती है जिनका वह व्रत रख रहा है। इससे श्रद्धा गहरी होती है और <b>व्रत कथा</b> का पुण्य कई गुना बढ़ जाता है। शास्त्रों में स्पष्ट कहा गया है कथा के बिना <b>व्रत</b> का फल अधूरा रहता है। यही कारण है कि हर व्रत में पूजा के बाद कथा पाठ को अनिवार्य माना जाता है।</p>
<h2>व्रत शुरू करने से पहले संकल्प क्यों लेना चाहिए?</h2>
<p>हर <b>हिंदू व्रत कथा</b> की शुरुआत संकल्प से होती है एक पवित्र प्रतिज्ञा कि आप यह व्रत किस देवता के लिए, किस उद्देश्य से और किन नियमों के साथ कर रहे हैं। संकल्प लेते समय अपना नाम, गोत्र, तिथि और मनोकामना मन में रखें। बिना संकल्प के किया गया व्रत अधूरा माना जाता है यह व्रत को एक सच्चे आध्यात्मिक अनुष्ठान का रूप देता है।</p>
<h2>व्रत कथा पढ़ने के फायदे क्या हैं?</h2>
<p><b>व्रत कथा</b> पढ़ने और सुनने के लाभ केवल धार्मिक नहीं, मानसिक और आत्मिक भी हैं। श्रद्धा से की गई <b>हिंदू व्रत कथा</b> से भक्त की मनोकामनाएं पूरी होती हैं, मन को शांति मिलती है और एकाग्रता बढ़ती है। कथा के माध्यम से देवी-देवताओं का आशीर्वाद प्राप्त होता है और जीवन की बाधाओं से मुक्ति मिलती है। जब पूरा परिवार मिलकर <b>सभी व्रत कथाएं हिंदी में</b> सुनता है, तो घर में प्रेम, सामंजस्य और सकारात्मक वातावरण का निर्माण होता है।</p>
<h2>व्रत कैसे करें - सही विधि और पूजन क्रम</h2>
<p>व्रत के दिन सुबह स्नान करके साफ वस्त्र धारण करें और पूजा स्थल को शुद्ध करें। मन में संकल्प लेकर देवता को अर्घ्य और पूजा अर्पित करें। इसके बाद <b>व्रत कथा</b> का पाठ करें या परिवार के साथ मिलकर सुनें यह पूरी पूजा का सबसे महत्वपूर्ण हिस्सा है। अंत में आरती करें और प्रसाद पूरे परिवार में बाँटें। व्रत के दिन सात्त्विक फलाहार लें, क्रोध और झूठ से बचें और दिन में सोने से परहेज करें।</p>
<h2>व्रत के दिन कौन-कौन सी गलतियाँ नहीं करनी चाहिए?</h2>
<p>बहुत से भक्त व्रत तो रखते हैं, लेकिन अनजाने में कुछ ऐसी गलतियाँ हो जाती हैं जिनसे <b>उपवास</b> का फल खंडित हो सकता है। ये रहीं सबसे आम गलतियाँ जिनसे बचना जरूरी है:</p>
<p><b>दिन में सोना :</b> व्रत के दिन दिन में सोना वर्जित माना जाता है, इससे व्रत खंडित हो सकता है।</p>
<p><b>कथा न सुनना :</b> अर्थात् व्रत की कथा सुने बिना उपवास अधूरा रहता है, चाहे पूजा कितनी भी विधिवत की गई हो।</p>
<p><b>क्रोध और कड़वे वचन :</b> व्रत के दौरान निंदा, चुगली, झूठ बोलना और क्रोध करना वर्जित है। मन, वाणी और कर्म तीनों की शुद्धता जरूरी है।</p>
<p><b>संकल्प न लेना :</b> बिना संकल्प के व्रत का आध्यात्मिक महत्व नहीं रहता। देवता का नाम, अपना नाम और मनोकामना स्पष्ट मन में रखकर संकल्प लेना आवश्यक है।</p>
<p><b>तामसिक भोजन लेना :</b> व्रत में केवल सात्त्विक फलाहार ग्रहण करना चाहिए। प्याज, लहसुन और मांसाहार पूर्णतः वर्जित हैं।</p>
<p><b>आरती और प्रसाद छोड़ना :</b> पूजा के बाद आरती करना और प्रसाद वितरण करना व्रत को पूर्ण बनाता है। इसे अनदेखा नहीं करना चाहिए।</p>`;

const sectionTitle = "m-0 font-hz-display text-[26px] font-normal leading-[1.3] text-bz-brown md:text-[32px]";
const prose =
  "[&_.bz-intro]:text-[18px]! [&_.bz-intro]:leading-[1.85]! [&_.bz-intro]:text-hz-ink! [&_a]:text-hz-link! [&_a]:underline [&_h2]:mb-2 [&_h2]:mt-5 [&_h2]:font-hz-display [&_h2]:text-[22px] [&_h2]:font-normal [&_h2]:leading-[1.35] [&_h2]:text-bz-brown";

async function VratSearchLoader() {
  const res = await getVratSearchEntries();
  if (res.ok) return <VratSearch items={res.data} />;
  // Request-time only: keeps a failed fetch out of the prerendered static shell.
  await connection();
  return <VratSearch items={[]} failed />;
}

async function VratCategories() {
  const cats = await getAllVratKathas();
  const allFailed = cats.every((c) => c.failed);
  // Request-time only: keeps a failed fetch out of the prerendered static shell.
  if (cats.some((c) => c.failed)) await connection();
  return (
    <Container className="flex flex-col gap-6 py-8 md:py-14">
      <h2 className={sectionTitle}>सभी हिंदू व्रत</h2>
      {allFailed && <StateError />}
      {!allFailed && (
      <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {cats.map(({ route, posts, total, failed }) => {
          const label = VRAT_HUB_LABELS[route.path];
          return (
            <li key={route.path} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-hz-rule bg-white">
              <Link
                href={`/${route.path}/`}
                className="group flex items-baseline justify-between gap-3 px-5 pb-3 pt-5 active:scale-[0.98] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong"
              >
                <h3 className="m-0 font-hz-display text-2xl font-normal leading-[1.3] text-bz-brown group-hover:text-hz-link">{label.name}</h3>
                {total > 0 && <span className="whitespace-nowrap text-sm font-bold text-hz-link">{total} कथाएँ</span>}
              </Link>
              {failed && <StateError compact className="border-t border-hz-rule px-5" />}
              {!failed && posts.length === 0 && (
                <StateEmpty compact message={EMPTY_COPY.vrat} hub={{ href: `/${route.path}`, label: HUB.vratKatha.label }} className="border-t border-hz-rule px-5" />
              )}
              {posts.slice(0, 3).map((p) => (
                <a
                  key={p.id}
                  href={toSitePath(p.link)}
                  className="flex min-h-12 items-center border-t border-hz-rule px-5 py-2 text-[17px] leading-snug text-hz-ink hover:bg-hz-band hover:text-hz-link motion-safe:transition-colors motion-safe:duration-150 motion-safe:ease-out-strong"
                >
                  {cleanVratTitle(p.title)}
                </a>
              ))}
              <Link
                href={`/${route.path}/`}
                className="flex min-h-12 items-center border-t border-hz-rule px-5 text-[15px] font-bold text-hz-link hover:bg-hz-band motion-safe:transition-colors motion-safe:duration-150 motion-safe:ease-out-strong"
              >
                सभी {label.short} कथाएँ
              </Link>
            </li>
          );
        })}
      </ul>
      )}
    </Container>
  );
}

function VratKathaPageContent() {
  return (
    <main id="main" className="flex-1 bg-hz-page font-hz-text text-hz-ink">
      <section className="border-b border-hz-rule bg-hz-band">
        <Container className="flex flex-wrap items-end justify-between gap-6 py-6 md:py-10">
          <div className="flex min-w-0 flex-[2_1_420px] flex-col gap-2.5">
            <nav aria-label="ब्रेडक्रम्ब" className="flex flex-wrap gap-2 text-[14px] text-hz-caption">
              <Link href="/" className="hover:text-hz-link">
                होम
              </Link>
              <span aria-hidden>/</span>
              <span>व्रत कथा</span>
            </nav>
            <h1 className="m-0 font-hz-display text-[32px] font-normal leading-[1.2] text-bz-brown md:text-[44px]">व्रत कथा</h1>
            <p className="m-0 max-w-[680px] text-[17px] leading-[1.65] text-hz-body">सभी हिंदू व्रत कथाएँ, पूजा विधि और महत्व।</p>
          </div>
          <VratSearchLoader />
        </Container>
      </section>

      <div className="pt-6 md:pt-10">
          <PanchangBand showAllLink={false} />
      </div>

      <VratCategories />

      <section className="border-t border-hz-rule">
        <Container className={`flex flex-col gap-3.5 py-8 md:py-14 ${prose}`}>
          <h2 className={sectionTitle}>सभी व्रत कथाएँ हिंदी में</h2>
          <div className="bz-intro text-hz-ink" dangerouslySetInnerHTML={{ __html: sanitizeWpHtml(INTRO) }} />
          <h2 className={`${sectionTitle} mt-4`}>व्रत और उपवास में क्या फर्क होता है?</h2>
          <IntroToggle intro={sanitizeWpHtml(DIFF_INTRO)} more={sanitizeWpHtml(DIFF_MORE)} />
        </Container>
      </section>
      <Newsletter />
    </main>
  );
}

/** One page-level Suspense boundary: the vrat-katha skeleton shows until the search data and the category cards are all ready, then the whole page appears at once. */
export default function VratKathaPage() {
  return (
    <Suspense fallback={<VratKathaPageSkeleton />}>
      <VratKathaPageContent />
      <JsonLd wpUrl={wpLink("/vrat-katha/")} />
    </Suspense>
  );
}
