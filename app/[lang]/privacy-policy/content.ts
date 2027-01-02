import { LINKS } from "../../_components/links";
import type { Lang } from "@/lib/english-path";

export type Inline = string | { href: string; label: string };
export type Block =
  | { type: "p"; text: Inline[] }
  | { type: "h3"; text: string }
  | { type: "ul"; items: string[] };
export type Section = { id: string; title: string; blocks: Block[] };
export type PrivacyContent = { updated: { iso: string; label: string }; intro: string; sections: Section[] };

const INTRO_HI =
  "BeyondZasya (beyondzasya.com) हिंदू पौराणिक कथाओं, व्रत कथाओं, मंदिरों, संस्कृति और विरासत से जुड़े लेख, वीडियो और वेब स्टोरीज़ प्रकाशित करता है। यह वेबसाइट Zasya Solutions चलाती है। इस पेज पर हम सीधे शब्दों में बताते हैं कि आपकी कौन-सी जानकारी हमारे पास आती है, हम उसका क्या करते हैं और आप उस पर क्या अधिकार रखते हैं। पढ़ने के लिए आपको न खाता बनाना पड़ता है, न कोई जानकारी देनी पड़ती है।";

const contactLinkHi = { href: LINKS.contact, label: "संपर्क पेज" };

const SECTIONS_HI: Section[] = [
  {
    id: "s1",
    title: "हम कौन-सी जानकारी लेते हैं",
    blocks: [
      { type: "p", text: ["हम केवल वही जानकारी लेते हैं जो आप ख़ुद देते हैं, या जो वेबसाइट चलाने के लिए ज़रूरी है।"] },
      { type: "h3", text: "जो जानकारी आप देते हैं" },
      {
        type: "ul",
        items: [
          "संपर्क फ़ॉर्म: आपका नाम, ईमेल पता, चुना गया विषय और आपका संदेश।",
          "न्यूज़लेटर: अगर आप सब्सक्राइब करते हैं, तो आपका ईमेल पता।",
        ],
      },
      { type: "h3", text: "जो जानकारी अपने-आप आती है" },
      {
        type: "p",
        text: [
          "जब आप कोई पेज खोलते हैं, तो वेबसाइट चलाने वाले सर्वर तकनीकी जानकारी दर्ज करते हैं, जैसे आपका IP पता, ब्राउज़र का प्रकार, खोला गया पेज और समय। इसका इस्तेमाल केवल वेबसाइट को सुरक्षित और ठीक से चलाने के लिए होता है।",
        ],
      },
      { type: "p", text: ["अगर आप कुकी सूचना में अनुमति देते हैं, तो हम Google Analytics से यह समझते हैं कि कौन-से लेख पढ़े जाते हैं। अनुमति के बिना यह लोड नहीं होता। हम विज्ञापन ट्रैकिंग टूल इस्तेमाल नहीं करते।"] },
    ],
  },
  {
    id: "s2",
    title: "जानकारी का इस्तेमाल",
    blocks: [
      {
        type: "ul",
        items: [
          "आपके संदेश का जवाब देने के लिए, जैसे लेख में सुधार, नए लेख या कथा का सुझाव, या साथ काम करने की बात।",
          "आपके कहने पर न्यूज़लेटर भेजने के लिए।",
          "वेबसाइट को सुरक्षित रखने और तकनीकी गड़बड़ियाँ ठीक करने के लिए।",
        ],
      },
      { type: "p", text: ["हम आपकी जानकारी न बेचते हैं, न किराये पर देते हैं, और न ही विज्ञापन के लिए किसी के साथ साझा करते हैं।"] },
    ],
  },
  {
    id: "s3",
    title: "दूसरी सेवाएँ",
    blocks: [
      { type: "p", text: ["वेबसाइट के कुछ हिस्से भरोसेमंद बाहरी सेवाओं की मदद से चलते हैं। ये सेवाएँ अपनी privacy policy के अनुसार काम करती हैं।"] },
      {
        type: "ul",
        items: [
          "ईमेल सेवा: संपर्क फ़ॉर्म से भेजा गया संदेश हमारी ईमेल सेवा (Google Workspace) के ज़रिए हमारी टीम तक पहुँचता है।",
          "English अनुवाद: हमारी वेबसाइट के अपने पेज (होम, श्रेणियाँ, खोज, हमारे बारे में आदि) और जिन लेखों, व्रत कथाओं और पेजों का English संस्करण बन चुका है, वे हमारी वेबसाइट पर ही (/en/ पते पर) English में दिखते हैं। इन लेखों का अनुवाद Cloudflare Workers AI लेख के प्रकाशित या बदले जाने पर एक बार करता है: हमारा सर्वर सिर्फ़ लेख का टेक्स्ट Cloudflare को भेजता है, आपकी कोई जानकारी नहीं। बना हुआ अनुवाद Vercel में सहेजा जाता है। जिस लेख, व्रत कथा या पेज का English संस्करण अभी नहीं बना है, उस पर English चुनने पर पेज Google Translate की वेबसाइट (translate.goog) पर खुलता है, जहाँ Google की privacy policy लागू होती है। हमारी वेबसाइट पर Google Translate की कोई स्क्रिप्ट नहीं चलती।",
          "Google Analytics: आपकी अनुमति के बाद ही लोड होता है, और कुकीज़ की मदद से बताता है कि कौन-से पेज देखे गए।",
          "न्यूज़लेटर: आपका ईमेल पता हमारी न्यूज़लेटर सेवा Brevo में रखा जाता है।",
          "Cloudflare Turnstile: संपर्क और न्यूज़लेटर फ़ॉर्म को स्पैम से बचाता है। इसके लिए Cloudflare आपके ब्राउज़र की तकनीकी जानकारी और IP पता जाँचता है।",
          "YouTube: वीडियो तभी लोड होता है जब आप उसे चलाने के लिए क्लिक करते हैं। हम YouTube का privacy-enhanced मोड (youtube-nocookie.com) इस्तेमाल करते हैं।",
          "सोशल लिंक: Instagram, Facebook या YouTube के लिंक पर क्लिक करने के बाद उन वेबसाइटों की अपनी नीतियाँ लागू होती हैं।",
        ],
      },
    ],
  },
  {
    id: "s4",
    title: "कुकीज़",
    blocks: [
      {
        type: "p",
        text: [
          "भाषा याद रखने के लिए हम कोई कुकी नहीं लगाते। English पेज हमारे /en/ पते पर या Google Translate की वेबसाइट पर खुलते हैं, इसलिए हमारी वेबसाइट आपकी भाषा की पसंद सेव नहीं करती।",
        ],
      },
      {
        type: "p",
        text: [
          "Google Analytics की कुकीज़ केवल आपकी अनुमति से लगती हैं। आप पेज के नीचे दिए \"Cookies Settings\" से अपनी पसंद कभी भी बदल सकते हैं, और अपने ब्राउज़र की सेटिंग्स से कुकीज़ देख या हटा सकते हैं।",
        ],
      },
    ],
  },
  {
    id: "s5",
    title: "जानकारी कितने समय तक रखते हैं",
    blocks: [
      {
        type: "ul",
        items: [
          "संपर्क संदेश: जब तक आपके सवाल या सुझाव पर काम पूरा न हो जाए, और उसके बाद उतने समय तक जितना रिकॉर्ड के लिए उचित हो।",
          "न्यूज़लेटर का ईमेल: जब तक आप अनसब्सक्राइब न करें।",
          "तकनीकी लॉग: थोड़े समय के लिए, फिर अपने-आप हट जाते हैं।",
        ],
      },
    ],
  },
  {
    id: "s6",
    title: "सुरक्षा",
    blocks: [
      {
        type: "p",
        text: [
          "वेबसाइट HTTPS पर चलती है, और आपकी जानकारी केवल उन्हीं लोगों तक पहुँचती है जिन्हें आपके संदेश का जवाब देना है। इंटरनेट पर कोई भी तरीका सौ प्रतिशत सुरक्षित नहीं होता, लेकिन हम आपकी जानकारी को सुरक्षित रखने के लिए उचित कदम उठाते हैं।",
        ],
      },
    ],
  },
  {
    id: "s7",
    title: "आपके अधिकार",
    blocks: [
      { type: "p", text: ["डिजिटल व्यक्तिगत डेटा संरक्षण अधिनियम, 2023 (DPDP Act) के तहत आपको ये अधिकार हैं:"] },
      {
        type: "ul",
        items: [
          "यह जानना कि आपकी कौन-सी जानकारी हमारे पास है।",
          "गलत जानकारी सुधरवाना या उसे हटवाना।",
          "दी गई सहमति कभी भी वापस लेना, जैसे न्यूज़लेटर से अनसब्सक्राइब करना।",
          "किसी शिकायत पर हमसे जवाब पाना।",
        ],
      },
      { type: "p", text: ["इनमें से किसी भी अधिकार के लिए ", contactLinkHi, " से लिखें।"] },
    ],
  },
  {
    id: "s8",
    title: "बच्चों की जानकारी",
    blocks: [
      {
        type: "p",
        text: [
          "हमारी सामग्री हर उम्र के पाठकों के लिए है, लेकिन हम जानबूझकर 18 साल से कम उम्र के बच्चों से जानकारी नहीं लेते। अगर किसी बच्चे ने माता-पिता की अनुमति के बिना हमें जानकारी भेजी है, तो हमें बताएँ, हम उसे हटा देंगे।",
        ],
      },
    ],
  },
  {
    id: "s9",
    title: "नीति में बदलाव",
    blocks: [
      {
        type: "p",
        text: [
          'वेबसाइट बदलने पर यह नीति भी बदल सकती है। हर बदलाव इसी पेज पर दिखेगा, और ऊपर "आख़िरी अपडेट" की तारीख़ बदल दी जाएगी।',
        ],
      },
    ],
  },
  {
    id: "s10",
    title: "संपर्क",
    blocks: [
      { type: "p", text: ["इस नीति के बारे में सवाल हों तो ", contactLinkHi, " से लिखें।"] },
      {
        type: "p",
        text: ["Zasya Solutions, 1st Floor Hall No. 102, STPI Building, SDA Complex, Kasumpti, Shimla, Himachal Pradesh 171009"],
      },
    ],
  },
];

const PRIVACY_HI: PrivacyContent = { updated: { iso: "2027-01-02", label: "2 जनवरी 2027" }, intro: INTRO_HI, sections: SECTIONS_HI };

const contactLinkEn = { href: LINKS.contact, label: "Contact page" };

const PRIVACY_EN: PrivacyContent = {
  updated: { iso: "2027-01-02", label: "2 January 2027" },
  intro:
    "BeyondZasya (beyondzasya.com) publishes articles, videos and web stories on Hindu mythology, vrat kathas, temples, culture and heritage. The website is run by Zasya Solutions. On this page we explain in plain words what information of yours reaches us, what we do with it and what rights you have over it. To read, you don't have to create an account or give any information.",
  sections: [
    {
      id: "s1",
      title: "What information we collect",
      blocks: [
        { type: "p", text: ["We collect only the information you give us yourself, or what is needed to run the website."] },
        { type: "h3", text: "Information you give us" },
        {
          type: "ul",
          items: [
            "Contact form: your name, email address, the topic you chose and your message.",
            "Newsletter: if you subscribe, your email address.",
          ],
        },
        { type: "h3", text: "Information that arrives automatically" },
        {
          type: "p",
          text: [
            "When you open a page, the servers that run the website record technical information, such as your IP address, browser type, the page opened and the time. This is used only to keep the website secure and working properly.",
          ],
        },
        { type: "p", text: ["If you allow it in the cookie notice, we use Google Analytics to see which articles are read. It does not load without your permission. We do not use advertising tracking tools."] },
      ],
    },
    {
      id: "s2",
      title: "How we use your information",
      blocks: [
        {
          type: "ul",
          items: [
            "To reply to your message, such as a correction to an article, a suggestion for a new article or katha, or a proposal to work together.",
            "To send the newsletter, at your request.",
            "To keep the website secure and fix technical problems.",
          ],
        },
        { type: "p", text: ["We do not sell or rent your information, and we do not share it with anyone for advertising."] },
      ],
    },
    {
      id: "s3",
      title: "Other services",
      blocks: [
        { type: "p", text: ["Some parts of the website run with the help of trusted outside services. These services work under their own privacy policies."] },
        {
          type: "ul",
          items: [
            "Email service: a message sent through the contact form reaches our team through our email service (Google Workspace).",
            "English translation: the pages we make ourselves (home, categories, search, about and so on) and every article, vrat katha or page that already has an English version are served in English on our own website (at the /en/ address). Cloudflare Workers AI translates an article once, when it is published or changed: our server sends Cloudflare only the text of the article, none of your information. The finished translation is stored on Vercel. For an article, vrat katha or page that doesn't have an English version yet, choosing English opens it on Google Translate's website (translate.goog), where Google's privacy policy applies. No Google Translate script runs on our website.",
            "Google Analytics: loads only after you allow it, and uses cookies to tell us which pages were viewed.",
            "Newsletter: your email address is kept with our newsletter service, Brevo.",
            "Cloudflare Turnstile: protects the contact and newsletter forms from spam. For this, Cloudflare checks technical information from your browser and your IP address.",
            "YouTube: a video loads only when you click to play it. We use YouTube's privacy-enhanced mode (youtube-nocookie.com).",
            "Social links: after you click a link to Instagram, Facebook or YouTube, those websites' own policies apply.",
          ],
        },
      ],
    },
    {
      id: "s4",
      title: "Cookies",
      blocks: [
        {
          type: "p",
          text: [
            "We do not set any cookie to remember your language. English pages open at our /en/ address or on Google Translate's website, so our website does not save your language choice.",
          ],
        },
        {
          type: "p",
          text: [
            "Google Analytics cookies are set only with your permission. You can change your choice at any time from \"Cookie Settings\" at the bottom of the page, and view or delete cookies from your browser's settings.",
          ],
        },
      ],
    },
    {
      id: "s5",
      title: "How long we keep information",
      blocks: [
        {
          type: "ul",
          items: [
            "Contact messages: until work on your question or suggestion is complete, and after that for as long as is reasonable for our records.",
            "Newsletter email: until you unsubscribe.",
            "Technical logs: for a short time, and then they are removed automatically.",
          ],
        },
      ],
    },
    {
      id: "s6",
      title: "Security",
      blocks: [
        {
          type: "p",
          text: [
            "The website runs on HTTPS, and your information reaches only the people who need to reply to your message. No method on the internet is a hundred percent secure, but we take reasonable steps to keep your information safe.",
          ],
        },
      ],
    },
    {
      id: "s7",
      title: "Your rights",
      blocks: [
        { type: "p", text: ["Under the Digital Personal Data Protection Act, 2023 (DPDP Act) you have these rights:"] },
        {
          type: "ul",
          items: [
            "To know what information of yours we hold.",
            "To have wrong information corrected or deleted.",
            "To withdraw the consent you gave at any time, such as unsubscribing from the newsletter.",
            "To receive a reply from us on any complaint.",
          ],
        },
        { type: "p", text: ["For any of these rights, write to us through the ", contactLinkEn, "."] },
      ],
    },
    {
      id: "s8",
      title: "Children's information",
      blocks: [
        {
          type: "p",
          text: [
            "Our content is for readers of every age, but we do not knowingly collect information from children under 18. If a child has sent us information without a parent's permission, tell us and we will delete it.",
          ],
        },
      ],
    },
    {
      id: "s9",
      title: "Changes to this policy",
      blocks: [
        {
          type: "p",
          text: [
            'This policy may change as the website changes. Every change will appear on this page, and the "Last updated" date above will be changed.',
          ],
        },
      ],
    },
    {
      id: "s10",
      title: "Contact",
      blocks: [
        { type: "p", text: ["If you have questions about this policy, write to us through the ", contactLinkEn, "."] },
        {
          type: "p",
          text: ["Zasya Solutions, 1st Floor Hall No. 102, STPI Building, SDA Complex, Kasumpti, Shimla, Himachal Pradesh 171009"],
        },
      ],
    },
  ],
};

/** The privacy policy per page language: the Hindi policy and its English translation. */
export const PRIVACY: Record<Lang, PrivacyContent> = { hi: PRIVACY_HI, en: PRIVACY_EN };
