import type { Lang } from "@/lib/english-path";

/**
 * The words of the About page, per page language. The Hindi body is the fallback copy of the live page, used only when
 * the WordPress page cannot be fetched or parsed; the English page always uses its own body.
 */
export type AboutCopy = {
  title: string;
  description: string;
  heading: string;
  /** Trusted HTML of the About page body. The first paragraph is the lead. */
  body: string;
  topicsHeading: string;
  topics: { mythology: string; heritage: string; culture: string; vrat: string };
  topicDesc: { mythology: string; heritage: string; culture: string };
  /** Description of the vrat card when the number of kathas is unknown. */
  vratFallbackDesc: string;
  vratDesc: (total: number) => string;
  authorsHeading: string;
  contactHeading: string;
  address: string;
  email: string;
  writeToUs: string;
  youtubeChannel: string;
};

export const ABOUT_COPY: Record<Lang, AboutCopy> = {
  hi: {
    title: "About - BeyondZasya",
    description: "Beyond Zasya के बारे में: हिंदू माइथोलॉजी, मंदिर, व्रत-त्योहार और संस्कृति पर प्रमाणिक जानकारी।",
    heading: "हमारे बारे में",
    body: `<p>Beyond Zasya एक आध्यात्मिक और सांस्कृतिक डिजिटल माध्यम है, जहाँ आपको हिंदू माइथोलॉजी, देवी-देवताओं की कथाएँ, मंदिरों से जुड़े रहस्य, व्रत-त्योहारों की सही विधियाँ और हमारी प्राचीन परंपराओं से जुड़ी प्रमाणिक जानकारी मिलती है।</p>
<p>इसके साथ-साथ Beyond Zasya समाज, देश और प्रदेश में हो रही गतिविधियों पर भी सजग दृष्टि रखता है। इतना ही नहीं, जहाँ संभव होता है वहाँ Zasya परिवार समाज के सहयोग और सहायता के लिए आगे आता है चाहे वह रोजगार से जुड़े प्रयास हों, पर्यावरण संरक्षण हो या लोगों की सुविधाओं के लिए डिजिटल प्लेटफ़ॉर्म का निर्माण।</p>
<p>हम प्राचीन ज्ञान और परंपराओं को गहराई से समझकर उन्हें सरल, सटीक और रोचक भाषा में प्रस्तुत करते हैं। हमारा उद्देश्य है कि आप अपनी संस्कृति, आस्था और सांस्कृतिक मूल्यों को सही तथ्यों के साथ आसानी से समझ सकें और उनसे भावनात्मक रूप से जुड़ सकें।</p>
<p>Beyond Zasya पर प्रकाशित हर लेख पूरी समझ, शोध और सत्यता के साथ तैयार किया जाता है, ताकि पाठकों को दी गई जानकारी पर पूरा भरोसा हो सके।</p>
<p>आप हमारे YouTube चैनल <a href="https://www.youtube.com/@zasyasolutions" target="_blank" rel="noopener"><b>ZASYA</b></a> से जुड़कर आध्यात्मिक और सांस्कृतिक ज्ञान की इस सुंदर यात्रा का हिस्सा बन सकते हैं।</p>`,
    topicsHeading: "हम क्या लिखते हैं",
    topics: { mythology: "माइथोलॉजी", heritage: "हैरिटेज", culture: "कल्चर", vrat: "व्रत कथा" },
    topicDesc: {
      mythology: "मंदिर, कहानियाँ और देवी-देवता।",
      heritage: "पवित्र स्थल, लेजेंड्स और पुस्तकें।",
      culture: "त्योहार, प्रतीक और रीति-रिवाज।",
    },
    vratFallbackDesc: "साप्ताहिक, मासिक और पर्वों की कथाएँ।",
    vratDesc: (total) => `${total} कथाएँ, विधि और महत्व के साथ।`,
    authorsHeading: "लेखक",
    contactHeading: "संपर्क",
    address: "पता",
    email: "ईमेल",
    writeToUs: "संपर्क फ़ॉर्म से लिखें",
    youtubeChannel: "ZASYA चैनल",
  },
  en: {
    title: "About - BeyondZasya",
    description: "About Beyond Zasya: authentic information on Hindu mythology, temples, vrats, festivals and culture.",
    heading: "About us",
    body: `<p>Beyond Zasya is a spiritual and cultural digital platform where you find Hindu mythology, the stories of the gods and goddesses, the mysteries of temples, the right methods for vrats and festivals, and authentic information about our ancient traditions.</p>
<p>Alongside this, Beyond Zasya keeps a watchful eye on what is happening in society, the country and the state. Wherever possible, the Zasya family also steps forward to help and support society, whether through efforts for employment, protecting the environment or building digital platforms for people's convenience.</p>
<p>We study ancient knowledge and traditions in depth and present them in simple, accurate and engaging language. Our aim is that you can easily understand your culture, faith and cultural values with the right facts and feel emotionally connected to them.</p>
<p>Every article published on Beyond Zasya is prepared with full understanding, research and accuracy, so that readers can trust the information they are given.</p>
<p>You can join our YouTube channel <a href="https://www.youtube.com/@zasyasolutions" target="_blank" rel="noopener"><b>ZASYA</b></a> and become part of this beautiful journey of spiritual and cultural knowledge.</p>`,
    topicsHeading: "What we write about",
    topics: { mythology: "Mythology", heritage: "Heritage", culture: "Culture", vrat: "Vrat Katha" },
    topicDesc: {
      mythology: "Temples, stories and gods and goddesses.",
      heritage: "Sacred sites, legends and books.",
      culture: "Festivals, symbols and rituals.",
    },
    vratFallbackDesc: "Weekly, monthly and festival kathas.",
    vratDesc: (total) => `${total} kathas, with vidhi and significance.`,
    authorsHeading: "Authors",
    contactHeading: "Contact",
    address: "Address",
    email: "Email",
    writeToUs: "Write to us through the contact form",
    youtubeChannel: "ZASYA channel",
  },
};
