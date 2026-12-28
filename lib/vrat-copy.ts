import type { Lang } from "./english-path.ts";

/**
 * The words of the vrat katha archives, per language and category path: the head of the page (live <title>, hero
 * heading, one-line intro, the long SEO copy), the section heading above the list, the names on the hub cards and tabs,
 * and the "more kathas" heading under a katha. Plain module, so node:test can load it.
 */
export type VratCopy = {
  /** Live <title>. */
  title: string;
  /** Hero heading. */
  heading: string;
  /** Section heading above the cards. */
  section: string;
  /** Trusted hero copy (HTML, from the live page). */
  desc: string;
  /** Short tab label on the category pages. */
  tab: string;
  /** Card name on the /vrat-katha/ hub. */
  hubName: string;
  /** "All {hubShort} kathas" link label on the hub card. */
  hubShort: string;
  /** One-line hero intro of the category page. */
  intro: string;
  /** Heading of the "more kathas" list under a katha of this category. */
  more: string;
};

/** The 6 category paths, in the order of the hub. */
export const VRAT_HUB_ORDER = [
  "weekly-vrat-katha",
  "masik-vrat-katha",
  "special-festivals-vrat-katha",
  "navratri-vrat-katha",
  "amavasya-vrat-katha",
  "special-sadhana-vrat-katha",
] as const;

/** Sibling-tab order on the category pages. */
export const VRAT_TAB_ORDER = [
  "weekly-vrat-katha",
  "masik-vrat-katha",
  "amavasya-vrat-katha",
  "special-festivals-vrat-katha",
  "navratri-vrat-katha",
  "special-sadhana-vrat-katha",
] as const;

export const VRAT_COPY: Record<Lang, Record<string, VratCopy>> = {
  hi: {
    "weekly-vrat-katha": {
      title: "Weekly Vrat Katha - BeyondZasya",
      heading: "साप्ताहिक व्रत कथा",
      section: "साप्ताहिक व्रत",
      desc: "सनातन धर्म में सप्ताह के प्रत्येक दिन किसी न किसी देवी-देवता को समर्पित है। Weekly Vrat Katha पढ़ने से व्रत का पूरा फल मिलता है और भक्तों को मनोवांछित फल, सुख-समृद्धि की प्राप्ति होती है। यहाँ सातों दिनों की सम्पूर्ण व्रत कथा पूजा विधि और व्रत के महत्व के साथ दी गई है। चाहे आप किसी एक दिन का व्रत रखते हों या पूरे सप्ताह की कथाएं पढ़ना चाहते हों सभी कथाएं यहाँ उपलब्ध हैं।",
      tab: "साप्ताहिक",
      hubName: "साप्ताहिक व्रत कथाएँ",
      hubShort: "साप्ताहिक",
      intro: "सप्ताह के सातों दिनों की व्रत कथा और पूजा विधि।",
      more: "साप्ताहिक व्रत की और कथाएँ",
    },
    "masik-vrat-katha": {
      title: "Masik Vrat Katha Collection | मासिक व्रत कथा संग्रह | सभी मासिक व्रत कथाएँ हिंदी में",
      heading: "मासिक व्रत कथा",
      section: "मासिक व्रत कथा",
      desc: "<strong>मासिक व्रत कथाएँ</strong> हिंदू धर्म में प्रत्येक माह किए जाने वाले विभिन्न व्रतों की पौराणिक कथाओं, धार्मिक महत्व और पूजा-विधि का संग्रह हैं।",
      tab: "मासिक",
      hubName: "मासिक व्रत कथाएँ",
      hubShort: "मासिक",
      intro: "हर माह के प्रमुख व्रतों की कथा, महत्व और पूजा विधि।",
      more: "मासिक व्रत की और कथाएँ",
    },
    "amavasya-vrat-katha": {
      title: "Amavasya Vrat Katha - BeyondZasya",
      heading: "अमावस्या व्रत कथा",
      section: "अमावस्या व्रत कथा",
      desc: "<strong>अमावस्या व्रत कथा</strong> हिंदू धर्म में अत्यंत महत्वपूर्ण मानी जाती है। इस कथा में पितरों के तर्पण, दान-पुण्य, भगवान विष्णु की उपासना तथा धर्ममय जीवन के महत्व का वर्णन किया गया है। श्रद्धापूर्वक अमावस्या व्रत करने से पितृदोष दूर होता है, सुख-समृद्धि बढ़ती है और परिवार में शांति एवं मंगल बना रहता है।",
      tab: "अमावस्या",
      hubName: "अमावस्या व्रत कथाएँ",
      hubShort: "अमावस्या",
      intro: "अमावस्या व्रत की कथा, पितृ तर्पण और पूजा विधि।",
      more: "अमावस्या की और कथाएँ",
    },
    "special-festivals-vrat-katha": {
      title: "Special Festivals Vrat Katha - BeyondZasya",
      heading: "विशेष पर्वों पर व्रत कथाएँ",
      section: "विशेष पर्वों पर व्रत कथाएँ",
      desc: "<strong>विशेष पर्वों पर व्रत कथाएँ</strong> भारतीय संस्कृति और धार्मिक परंपराओं का महत्वपूर्ण हिस्सा हैं। ये कथाएँ विभिन्न त्योहारों एवं व्रतों के महत्व, उनकी उत्पत्ति तथा उनसे जुड़ी मान्यताओं का वर्णन करती हैं। इनका श्रवण और पाठ श्रद्धा, भक्ति, सकारात्मकता तथा आध्यात्मिक जागरूकता को बढ़ाने में सहायक माना जाता है।",
      tab: "विशेष पर्व",
      hubName: "विशेष पर्वों पर व्रत कथाएँ",
      hubShort: "पर्व",
      intro: "विशेष पर्वों और त्योहारों के व्रत की कथाएँ।",
      more: "विशेष पर्वों की और कथाएँ",
    },
    "navratri-vrat-katha": {
      title: "Navratri Vrat Katha - BeyondZasya",
      heading: "नवरात्रि की दैनिक कथाएँ",
      section: "नवरात्रि की दैनिक कथाएँ",
      desc: "<strong>नवरात्रि की दैनिक कथाएँ</strong> माँ दुर्गा के नौ स्वरूपों की महिमा, उनकी दिव्य शक्तियों और भक्तों पर होने वाली कृपा का वर्णन करती हैं। नवरात्रि के प्रत्येक दिन की कथा श्रद्धा, भक्ति, साहस और धर्म के मार्ग पर चलने की प्रेरणा देती है तथा आध्यात्मिक उन्नति का संदेश प्रदान करती है।",
      tab: "नवरात्रि",
      hubName: "नवरात्रि की दैनिक कथाएँ",
      hubShort: "नवरात्रि",
      intro: "माँ दुर्गा के नौ स्वरूपों की दैनिक कथाएँ।",
      more: "नवरात्रि की और कथाएँ",
    },
    "special-sadhana-vrat-katha": {
      title: "Special Sadhana Vrat Katha - BeyondZasya",
      heading: "विशेष साधना व्रत कथाएँ",
      section: "विशेष साधना व्रत कथाएँ",
      desc: "<strong>विशेष साधना व्रत कथाएँ</strong> आध्यात्मिक साधना, तप, भक्ति और आत्मिक उन्नति से जुड़ी प्रेरणादायक कथाओं का संग्रह हैं। ये कथाएँ विभिन्न व्रतों और साधनाओं के महत्व, उनके नियमों तथा प्राप्त होने वाले आध्यात्मिक और लौकिक फलों का वर्णन करती हैं, जिससे श्रद्धालुओं को साधना मार्ग पर आगे बढ़ने की प्रेरणा मिलती है।",
      tab: "विशेष साधना",
      hubName: "विशेष साधना व्रत कथाएँ",
      hubShort: "साधना",
      intro: "साधना, तप और भक्ति से जुड़ी व्रत कथाएँ।",
      more: "विशेष साधना की और कथाएँ",
    },
  },
  en: {
    "weekly-vrat-katha": {
      title: "Weekly Vrat Katha - BeyondZasya",
      heading: "Weekly Vrat Katha",
      section: "Weekly Vrats",
      desc: "In Sanatan Dharma every day of the week is dedicated to a deity. Reading the Weekly Vrat Katha brings the full fruit of the fast and grants devotees their wishes, happiness and prosperity. Here the complete vrat katha of all seven days is given, with the puja vidhi and the significance of the fast. Whether you keep the fast of one day or want to read the kathas of the whole week, all of them are available here.",
      tab: "Weekly",
      hubName: "Weekly Vrat Kathas",
      hubShort: "Weekly",
      intro: "The vrat katha and puja vidhi for all seven days of the week.",
      more: "More weekly vrat kathas",
    },
    "masik-vrat-katha": {
      title: "Masik Vrat Katha Collection | All Monthly Vrat Kathas - BeyondZasya",
      heading: "Monthly Vrat Katha",
      section: "Monthly Vrat Kathas",
      desc: "<strong>Monthly vrat kathas</strong> are a collection of the legends, religious significance and puja vidhi of the various fasts observed every month in Hinduism.",
      tab: "Monthly",
      hubName: "Monthly Vrat Kathas",
      hubShort: "Monthly",
      intro: "The katha, significance and puja vidhi of the main fasts of every month.",
      more: "More monthly vrat kathas",
    },
    "amavasya-vrat-katha": {
      title: "Amavasya Vrat Katha - BeyondZasya",
      heading: "Amavasya Vrat Katha",
      section: "Amavasya Vrat Katha",
      desc: "<strong>The Amavasya vrat katha</strong> is considered very important in Hinduism. It describes tarpan for the ancestors, charity and good deeds, the worship of Lord Vishnu and the importance of a life of dharma. Observing the Amavasya vrat with devotion removes pitru dosha, increases happiness and prosperity, and keeps the family peaceful and blessed.",
      tab: "Amavasya",
      hubName: "Amavasya Vrat Kathas",
      hubShort: "Amavasya",
      intro: "The Amavasya vrat katha, tarpan for the ancestors and the puja vidhi.",
      more: "More Amavasya kathas",
    },
    "special-festivals-vrat-katha": {
      title: "Special Festivals Vrat Katha - BeyondZasya",
      heading: "Vrat Kathas for Special Festivals",
      section: "Vrat Kathas for Special Festivals",
      desc: "<strong>Vrat kathas for special festivals</strong> are an important part of Indian culture and religious tradition. These stories describe the significance of various festivals and fasts, their origins and the beliefs attached to them. Listening to them and reciting them is considered helpful in growing devotion, positivity and spiritual awareness.",
      tab: "Special festivals",
      hubName: "Vrat Kathas for Special Festivals",
      hubShort: "Festival",
      intro: "The vrat kathas of special festivals and celebrations.",
      more: "More festival kathas",
    },
    "navratri-vrat-katha": {
      title: "Navratri Vrat Katha - BeyondZasya",
      heading: "Daily Navratri Kathas",
      section: "Daily Navratri Kathas",
      desc: "<strong>The daily Navratri kathas</strong> describe the glory of the nine forms of Goddess Durga, her divine powers and the grace she shows her devotees. The katha of each day of Navratri inspires faith, devotion, courage and a life on the path of dharma, and carries the message of spiritual growth.",
      tab: "Navratri",
      hubName: "Daily Navratri Kathas",
      hubShort: "Navratri",
      intro: "The daily kathas of the nine forms of Goddess Durga.",
      more: "More Navratri kathas",
    },
    "special-sadhana-vrat-katha": {
      title: "Special Sadhana Vrat Katha - BeyondZasya",
      heading: "Special Sadhana Vrat Kathas",
      section: "Special Sadhana Vrat Kathas",
      desc: "<strong>Special sadhana vrat kathas</strong> are a collection of inspiring stories about spiritual practice, austerity, devotion and inner growth. They describe the importance of various fasts and sadhanas, their rules and the spiritual and worldly fruits they bring, inspiring devotees to move ahead on the path of sadhana.",
      tab: "Special sadhana",
      hubName: "Special Sadhana Vrat Kathas",
      hubShort: "Sadhana",
      intro: "Vrat kathas about sadhana, austerity and devotion.",
      more: "More special sadhana kathas",
    },
  },
};

/** The seven weekdays, Sunday first, with the deity of the day. `match` are the Hindi title spellings that identify a weekday (the WordPress titles are Hindi). */
export const VRAT_WEEKDAYS = [
  { match: ["रविवार"] },
  { match: ["सोमवार"] },
  { match: ["मंगलवार"] },
  { match: ["बुधवार"] },
  { match: ["गुरुवार", "बृहस्पति"] },
  { match: ["शुक्रवार"] },
  { match: ["शनिवार", "शनिदेव"] },
] as const;

/** Day and deity names, in the order of VRAT_WEEKDAYS. */
export const VRAT_WEEKDAY_COPY: Record<Lang, { day: string; deity: string }[]> = {
  hi: [
    { day: "रविवार", deity: "सूर्य देव" },
    { day: "सोमवार", deity: "भगवान शिव" },
    { day: "मंगलवार", deity: "हनुमान जी" },
    { day: "बुधवार", deity: "बुध देव" },
    { day: "गुरुवार", deity: "बृहस्पति देव" },
    { day: "शुक्रवार", deity: "संतोषी माता" },
    { day: "शनिवार", deity: "शनि देव" },
  ],
  en: [
    { day: "Sunday", deity: "Surya Dev" },
    { day: "Monday", deity: "Lord Shiva" },
    { day: "Tuesday", deity: "Hanuman Ji" },
    { day: "Wednesday", deity: "Budh Dev" },
    { day: "Thursday", deity: "Brihaspati Dev" },
    { day: "Friday", deity: "Santoshi Mata" },
    { day: "Saturday", deity: "Shani Dev" },
  ],
};

/** Index (0 = Sunday) of the weekday named in a Hindi title, or -1. */
export function weekdayIndex(hindiTitle: string): number {
  return VRAT_WEEKDAYS.findIndex((w) => w.match.some((m) => hindiTitle.includes(m)));
}

/** The words of the vrat katha pages around the kathas themselves, per page language. */
export type VratPageCopy = {
  /** The hub page (/vrat-katha/). */
  hub: {
    title: string;
    description: string;
    /** Breadcrumb and heading, and the vrat-katha crumb of the pages below it. */
    name: string;
    tagline: string;
    searchLabel: string;
    searchPlaceholder: string;
    searchResults: string;
    allVrats: string;
    kathaCount: (total: number) => string;
    allOf: (short: string) => string;
    introHeading: string;
    /** Trusted HTML with the live site's own links; run it through rewriteInternalLinks. */
    intro: string;
    diffHeading: string;
    diffIntro: string;
    diffMore: string;
  };
  archive: {
    today: string;
    tabs: string;
    about: (heading: string) => string;
  };
  view: {
    updated: string;
    share: string;
    prev: string;
    next: string;
    prevNext: string;
    upcoming: string;
    moreOf: (parent: string) => string;
  };
  ekadashi: {
    heading: string;
    intro: string;
    more: string;
    next: string;
    today: string;
    read: string;
  };
};

export const VRAT_PAGE_COPY: Record<Lang, VratPageCopy> = {
  hi: {
    hub: {
      title: "All Vrat Katha in Hindi | सभी हिंदू व्रत कथाएं, पूजा विधि और महत्व - Beyond Zasya",
      description:
        "Read all Hindu Vrat Katha in Hindi - Ekadashi, Somwar, Navratri, Karva Chauth, Satyanarayan & more. सभी व्रत कथाएं, उपवास विधि और धार्मिक महत्व एक जगह पढ़ें।",
      name: "व्रत कथा",
      tagline: "सभी हिंदू व्रत कथाएँ, पूजा विधि और महत्व।",
      searchLabel: "व्रत कथा खोजें",
      searchPlaceholder: "व्रत या देवता का नाम लिखें",
      searchResults: "व्रत कथा खोज परिणाम",
      allVrats: "सभी हिंदू व्रत",
      kathaCount: (total) => `${total} कथाएँ`,
      allOf: (short) => `सभी ${short} कथाएँ`,
      introHeading: "सभी व्रत कथाएँ हिंदी में",
      intro: `<p>BeyondZasya पर <b>सभी प्रमुख हिंदू व्रत कथाएं हिंदी में</b> एक ही जगह उपलब्ध हैं – चाहे सोमवार की भगवान शिव से जुड़ी <a href="https://beyondzasya.com/vrat-katha/somwar-vratkatha/"><b>सोमवार व्रत कथा</b></a> हो, देवगुरु बृहस्पति की कृपा के लिए <a href="https://beyondzasya.com/vrat-katha/brihaspativar-vratkatha/"><b>बृहस्पतिवार व्रत कथा</b></a>, पति की लंबी उम्र के लिए <a href="https://beyondzasya.com/vrat-katha/karva-chauth-vratkatha/"><b>करवा चौथ व्रत कथा</b></a>, या भगवान विष्णु को प्रसन्न करने के लिए <a href="https://beyondzasya.com/vrat-katha/ekadashi-vrat-katha/"><b>एकादशी व्रत कथा</b></a> यहाँ सब कुछ सुविधाजनक रूप से मिलता है। इसी तरह पितरों की शांति के लिए <b>अमावस्या व्रत कथा</b>, श्रीकृष्ण के जन्मोत्सव पर <a href="https://beyondzasya.com/vrat-katha/janmashtami-vratkatha/"><b>जन्माष्टमी व्रत कथा</b></a>, माँ दुर्गा की उपासना में <b>नवरात्रि व्रत कथा</b> और घर-परिवार की सुख-समृद्धि के लिए <b>सत्यनारायण व्रत कथा</b> का पाठ किया जाता है।</p>`,
      diffHeading: "व्रत और उपवास में क्या फर्क होता है?",
      diffIntro: `<p>बहुत से लोग इन दोनों को एक ही मानते हैं, लेकिन इनमें गहरा अंतर है। उपवास केवल शरीर का परहेज है यानी भोजन से दूरी। जबकि <b>व्रत</b> एक पूर्ण संकल्प है जिसमें मन, वाणी और कर्म तीनों की शुद्धि जरूरी होती है।</p>
<p><b>हिंदू व्रत कथाओं</b> में यही संदेश बार-बार मिलता है कि व्रत केवल पेट का नहीं, मन का भी होता है। इसीलिए उपवास के साथ-साथ पूजा, कथा श्रवण और आचरण की पवित्रता भी उतनी ही आवश्यक है।</p>`,
      diffMore: `<h2>व्रत में कथा सुनना क्यों जरूरी है?</h2>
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
<p><b>आरती और प्रसाद छोड़ना :</b> पूजा के बाद आरती करना और प्रसाद वितरण करना व्रत को पूर्ण बनाता है। इसे अनदेखा नहीं करना चाहिए।</p>`,
    },
    archive: { today: "आज", tabs: "व्रत कथा के प्रकार", about: (heading) => `${heading} के बारे में` },
    view: {
      updated: "अपडेट:",
      share: "यह कथा भेजें",
      prev: "पिछली कथा",
      next: "अगली कथा",
      prevNext: "पिछली और अगली कथा",
      upcoming: "आगे आने वाली एकादशियाँ",
      moreOf: (parent) => `${parent}: और कथाएँ`,
    },
    ekadashi: {
      heading: "सालभर की एकादशियाँ",
      intro: "हिन्दू पंचांग के क्रम में, मार्गशीर्ष से कार्तिक तक। किसी भी एकादशी की कथा पढ़ें या सुनें।",
      more: "एकादशी की और कथाएँ",
      next: "अगली एकादशी",
      today: "आज एकादशी है",
      read: "कथा पढ़ें →",
    },
  },
  en: {
    hub: {
      title: "All Vrat Katha | All Hindu Vrat Kathas, Puja Vidhi and Significance - Beyond Zasya",
      description:
        "Read all Hindu vrat kathas: Ekadashi, Somwar, Navratri, Karva Chauth, Satyanarayan and more. All vrat kathas, fasting rules and religious significance in one place.",
      name: "Vrat Katha",
      tagline: "All Hindu vrat kathas, puja vidhi and significance.",
      searchLabel: "Search vrat kathas",
      searchPlaceholder: "Type the name of a vrat or deity",
      searchResults: "Vrat katha search results",
      allVrats: "All Hindu vrats",
      kathaCount: (total) => `${total} kathas`,
      allOf: (short) => `All ${short} kathas`,
      introHeading: "All vrat kathas",
      intro: `<p>On BeyondZasya, <b>all the major Hindu vrat kathas</b> are available in one place, whether it is the <a href="https://beyondzasya.com/vrat-katha/somwar-vratkatha/"><b>Somwar Vrat Katha</b></a> of Monday linked to Lord Shiva, the <a href="https://beyondzasya.com/vrat-katha/brihaspativar-vratkatha/"><b>Brihaspativar Vrat Katha</b></a> for the grace of Devguru Brihaspati, the <a href="https://beyondzasya.com/vrat-katha/karva-chauth-vratkatha/"><b>Karva Chauth Vrat Katha</b></a> for a husband's long life, or the <a href="https://beyondzasya.com/vrat-katha/ekadashi-vrat-katha/"><b>Ekadashi Vrat Katha</b></a> to please Lord Vishnu. You will find it all here, conveniently. In the same way, the <b>Amavasya Vrat Katha</b> is read for the peace of the ancestors, the <a href="https://beyondzasya.com/vrat-katha/janmashtami-vratkatha/"><b>Janmashtami Vrat Katha</b></a> on Shri Krishna's birth celebration, the <b>Navratri Vrat Katha</b> in worship of Goddess Durga, and the <b>Satyanarayan Vrat Katha</b> for the happiness and prosperity of the home and family.</p>`,
      diffHeading: "What is the difference between a vrat and upavasa?",
      diffIntro: `<p>Many people take the two to be the same, but there is a deep difference. Upavasa is only restraint of the body, that is, keeping away from food. A <b>vrat</b>, on the other hand, is a complete resolve in which purity of mind, speech and action are all essential.</p>
<p>The same message comes again and again in the <b>Hindu vrat kathas</b>: a vrat is not only of the stomach but of the mind as well. That is why, along with fasting, worship, listening to the katha and purity of conduct are just as necessary.</p>`,
      diffMore: `<h2>Why is listening to the katha important in a vrat?</h2>
<p>When a devotee listens to or reads a <b>vrat katha</b>, the leela and glory of the deity whose vrat they are keeping settles in the mind. This deepens faith and multiplies the merit of the <b>vrat katha</b>. The scriptures say clearly that without the katha the fruit of a <b>vrat</b> remains incomplete. This is why reciting the katha after the worship is considered essential in every vrat.</p>
<h2>Why should you take a sankalp before starting a vrat?</h2>
<p>Every <b>Hindu vrat katha</b> begins with a sankalp, a sacred pledge that you are keeping this vrat for a particular deity, for a particular purpose and with particular rules. While taking the sankalp, keep your name, gotra, date and wish in mind. A vrat kept without a sankalp is considered incomplete; the sankalp gives the vrat the form of a true spiritual ritual.</p>
<h2>What are the benefits of reading a vrat katha?</h2>
<p>The benefits of reading and listening to a <b>vrat katha</b> are not only religious but mental and spiritual too. A <b>Hindu vrat katha</b> heard with faith fulfils the devotee's wishes, brings peace of mind and increases concentration. Through the katha the blessings of the gods and goddesses are received and one is freed from the obstacles of life. When the whole family listens together to <b>all the vrat kathas</b>, love, harmony and a positive atmosphere are created in the home.</p>
<h2>How to keep a vrat: the right method and order of worship</h2>
<p>On the day of the vrat, bathe in the morning, put on clean clothes and purify the place of worship. Take the sankalp in your mind and offer arghya and worship to the deity. After this, recite the <b>vrat katha</b> or listen to it together with the family; this is the most important part of the whole worship. At the end, perform the aarti and distribute the prasad among the whole family. On the day of the vrat, eat a sattvic fruit diet, avoid anger and lies, and refrain from sleeping during the day.</p>
<h2>What mistakes should you avoid on the day of a vrat?</h2>
<p>Many devotees keep a vrat but, without knowing it, make mistakes that can break the fruit of the <b>fast</b>. Here are the most common mistakes to avoid:</p>
<p><b>Sleeping during the day:</b> Sleeping in the daytime on the day of a vrat is considered forbidden, and it can break the vrat.</p>
<p><b>Not listening to the katha:</b> The fast remains incomplete without hearing the vrat katha, however properly the worship is done.</p>
<p><b>Anger and harsh words:</b> During a vrat, criticising others, gossip, lying and anger are forbidden. Purity of mind, speech and action is essential.</p>
<p><b>Not taking the sankalp:</b> Without a sankalp a vrat loses its spiritual significance. It is necessary to take the sankalp keeping the deity's name, your own name and your wish clearly in mind.</p>
<p><b>Eating tamasic food:</b> In a vrat only a sattvic fruit diet should be taken. Onion, garlic and non-vegetarian food are completely forbidden.</p>
<p><b>Skipping the aarti and prasad:</b> Performing the aarti after the worship and distributing the prasad completes the vrat. It should not be ignored.</p>`,
    },
    archive: { today: "Today", tabs: "Types of vrat katha", about: (heading) => `About ${heading}` },
    view: {
      updated: "Updated:",
      share: "Share this katha",
      prev: "Previous katha",
      next: "Next katha",
      prevNext: "Previous and next katha",
      upcoming: "Upcoming Ekadashis",
      moreOf: (parent) => `${parent}: more kathas`,
    },
    ekadashi: {
      heading: "The Ekadashis of the year",
      intro: "In the order of the Hindu calendar, from Margashirsha to Kartik. Read or listen to the katha of any Ekadashi.",
      more: "More Ekadashi kathas",
      next: "Next Ekadashi",
      today: "Ekadashi is today",
      read: "Read the katha →",
    },
  },
};
