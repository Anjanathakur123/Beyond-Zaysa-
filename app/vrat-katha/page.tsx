import type { Metadata } from "next";
import Image from "next/image";
import { rewriteInternalLinks } from "@/lib/routes";
import { DeityGrid } from "../_components/DeityGrid";
import { IntroToggle } from "../_components/IntroToggle";
import { PageHero } from "../_components/PageHero";
import { Container } from "../_components/SectionHeading";
import { Sidebar } from "../_components/Sidebar";
import { VratTypeCards } from "../_components/VratTypeCards";

export const metadata: Metadata = {
  title: "All Vrat Katha in Hindi | सभी हिंदू व्रत कथाएं, पूजा विधि और महत्व - Beyond Zasya",
  description:
    "Read all Hindu Vrat Katha in Hindi - Ekadashi, Somwar, Navratri, Karva Chauth, Satyanarayan & more. सभी व्रत कथाएं, उपवास विधि और धार्मिक महत्व एक जगह पढ़ें।",
  alternates: { canonical: "/vrat-katha" },
};

const HERO = "https://beyondzasya.com/wp-content/uploads/2025/07/fcc5ee70c1a0413d8798ccd8c7c5a509e2bf1372.png";

const HERO_COPY =
  "<b>व्रत कथा</b> का अर्थ है उपवास के दौरान सुनी या पढ़ी जाने वाली पवित्र धार्मिक कहानियाँ, जिनमें किसी देवी-देवता की महिमा, पूजा के नियम और पौराणिक प्रसंगों का वर्णन होता है। हिंदू धर्म में इसके बिना व्रत अधूरा माना जाता है। शास्त्रों के अनुसार, कथा श्रवण ही वह माध्यम है जिससे भक्त की श्रद्धा गहरी होती है और व्रत का पुण्य कई गुना बढ़ जाता है।";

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

export default function VratKathaPage() {
  return (
    <main id="main" className="flex-1 bg-white">
      <PageHero
        image={HERO}
        overlay="brown"
        title="व्रत कथा"
        titleClassName="font-heading font-semibold"
        imageClassName="object-center"
        heightClassName="min-h-[275px] md:min-h-[375px]"
        description={HERO_COPY}
        descriptionClassName="max-w-[780px] text-sm md:text-base"
      />
      <Container className="grid grid-cols-[minmax(0,1fr)] gap-[30px] py-6 lg:grid-cols-[minmax(0,1fr)_29.3%] lg:py-[34px]">
        <div className="flex min-w-0 flex-col lg:px-6">
          <h2 className="pb-5 pt-3 font-heading text-2xl font-semibold leading-[1.4] text-bz-brown md:text-[30px]">
            सभी हिंदू व्रत
          </h2>
          <div className="bz-intro bz-vrat text-sm leading-[1.5] text-black md:text-base" dangerouslySetInnerHTML={{ __html: INTRO }} />
          <div className="flex justify-center pb-2 pt-1">
            <Image
              src="https://beyondzasya.com/wp-content/uploads/2025/09/vrat-katha.png"
              alt="vrat katha"
              width={512}
              height={341}
              sizes="(min-width: 1024px) 512px, 100vw"
              priority
              className="h-auto w-full max-w-[512px]"
            />
          </div>
          <section aria-labelledby="fark-title">
            <h2 id="fark-title" className="pb-4 pt-4 font-body text-xl font-semibold leading-[1.5] text-bz-brown md:text-2xl">
              व्रत और उपवास में क्या फर्क होता है?
            </h2>
            <div className="bz-vrat">
              <IntroToggle intro={DIFF_INTRO} more={DIFF_MORE} />
            </div>
          </section>
          <VratTypeCards />
        </div>
        <Sidebar />
      </Container>
      <DeityGrid />
    </main>
  );
}
