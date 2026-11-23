import type { Metadata } from "next";
import { Suspense } from "react";
import { extractAboutText } from "@/lib/article";
import { safe } from "@/lib/safe";
import { getPageBySlug } from "@/lib/wordpress";
import { PageHero } from "../_components/PageHero";
import { Container } from "../_components/SectionHeading";
import { Sidebar } from "../_components/Sidebar";
import { Skeleton } from "../_components/Skeletons";

export const metadata: Metadata = {
  title: "About - BeyondZasya",
  description: "About Us",
  alternates: { canonical: "/about" },
};

const ABOUT_HERO = "/images/heroes/sacred-sites.webp";

/** Fallback copy, identical to the live page, used only when the WordPress page cannot be fetched or parsed. */
const FALLBACK = `<p>Beyond Zasya एक आध्यात्मिक और सांस्कृतिक डिजिटल माध्यम है, जहाँ आपको हिंदू माइथोलॉजी, देवी-देवताओं की कथाएँ, मंदिरों से जुड़े रहस्य, व्रत-त्योहारों की सही विधियाँ और हमारी प्राचीन परंपराओं से जुड़ी प्रमाणिक जानकारी मिलती है।</p>
<p>इसके साथ-साथ Beyond Zasya समाज, देश और प्रदेश में हो रही गतिविधियों पर भी सजग दृष्टि रखता है। इतना ही नहीं, जहाँ संभव होता है वहाँ Zasya परिवार समाज के सहयोग और सहायता के लिए आगे आता है चाहे वह रोजगार से जुड़े प्रयास हों, पर्यावरण संरक्षण हो या लोगों की सुविधाओं के लिए डिजिटल प्लेटफ़ॉर्म का निर्माण।</p>
<p>हम प्राचीन ज्ञान और परंपराओं को गहराई से समझकर उन्हें सरल, सटीक और रोचक भाषा में प्रस्तुत करते हैं। हमारा उद्देश्य है कि आप अपनी संस्कृति, आस्था और सांस्कृतिक मूल्यों को सही तथ्यों के साथ आसानी से समझ सकें और उनसे भावनात्मक रूप से जुड़ सकें।</p>
<p>Beyond Zasya पर प्रकाशित हर लेख पूरी समझ, शोध और सत्यता के साथ तैयार किया जाता है, ताकि पाठकों को दी गई जानकारी पर पूरा भरोसा हो सके।</p>
<p>आप हमारे YouTube चैनल <a href="https://www.youtube.com/@zasyasolutions" target="_blank" rel="noopener"><b>ZASYA</b></a> से जुड़कर आध्यात्मिक और सांस्कृतिक ज्ञान की इस सुंदर यात्रा का हिस्सा बन सकते हैं।</p>`;

async function AboutText() {
  const page = await safe(getPageBySlug("about"), null);
  const html = page ? extractAboutText(page.content) : "";
  return (
    <div
      className="bz-about text-base leading-[1.5] text-black [&_p]:mb-4"
      dangerouslySetInnerHTML={{ __html: html.trim() ? html : FALLBACK }}
    />
  );
}

export default function AboutPage() {
  return (
    <main id="main" className="flex-1 bg-white">
      {/* The live banner has no image; this reuses the site's own sacred-sites banner (centred temple) so it matches the category heroes. */}
      <PageHero
        image={ABOUT_HERO}
        imageClassName="object-center"
        overlay="brown"
        title="About Us"
        titleClassName="font-heading font-bold [font-synthesis-weight:auto]"
      />
      <Container className="grid grid-cols-[minmax(0,1fr)] gap-[30px] py-6 lg:grid-cols-[minmax(0,1fr)_29.3%] lg:py-6">
        <div className="min-w-0 lg:pr-3">
          <Suspense fallback={<Skeleton className="h-56" />}>
            <AboutText />
          </Suspense>
        </div>
        <Sidebar />
      </Container>
    </main>
  );
}
