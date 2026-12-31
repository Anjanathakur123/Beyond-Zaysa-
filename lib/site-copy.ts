/**
 * Copy of the site chrome (menus, header, footer, cookie bar, pagination, the 404 page, default metadata) in every
 * language. Hindi is the original; English mirrors it key for key (the type and lib/copy-parity.test.ts check that).
 * Links live in app/_components/links.ts; the labels here are keyed the same way. Plain module, so client components
 * and node:test can load it.
 */
import type { Lang } from "./english-path";

const hi = {
  meta: {
    title: "Beyond Zasya | माइथोलॉजी, हेरिटेज और कल्चर",
    description: "धर्म, कथा और तथ्य: व्रत-त्योहार, मंदिर, माइथोलॉजी और ट्रेंडिंग खबरें, शोध-आधारित।",
  },
  /** Main sections, keyed like LINKS. `storiesShort` is the web stories link in the mobile section strip. */
  nav: {
    explore: "एक्सप्लोर",
    mythology: "माइथोलॉजी",
    heritage: "हैरिटेज",
    culture: "कल्चर",
    vratKatha: "व्रत कथा",
    news: "न्यूज़",
    videos: "वीडियो",
    about: "हमारे बारे में",
    stories: "वेब स्टोरी",
    storiesShort: "स्टोरी",
    contact: "संपर्क",
  },
  /** Hub sub-sections (mobile menu), keyed like HUBS[].children. */
  subsections: {
    temples: "मंदिर",
    mythStories: "कहानियाँ",
    gods: "हिंदू देवी-देवता",
    sacredSites: "पवित्र स्थल",
    legends: "लेजेंड्स",
    books: "पुस्तकें",
    festivals: "त्योहार",
    rituals: "रीति-रिवाज",
    symbols: "प्रतीक",
  },
  /** "All of this hub" link at the top of each hub in the mobile menu. */
  hubAll: {
    mythology: "सभी माइथोलॉजी",
    heritage: "सभी हैरिटेज",
    culture: "सभी कल्चर",
  },
  header: {
    homeLabel: "Beyond Zasya, होम",
    mainMenu: "मुख्य मेनू",
    sections: "सेक्शन",
    search: "खोजें",
    searchPlaceholder: "मंदिर, कथा, त्योहार खोजें",
    openMenu: "मेनू खोलें",
    menu: "मेनू",
    closeMenu: "मेनू बंद करें",
  },
  language: {
    group: "भाषा",
    switchToEnglish: "EN, भाषा बदलें: English",
    switchToHindi: "भाषा बदलें: हिंदी",
  },
  footer: {
    explore: "एक्सप्लोर",
    resources: "रिसोर्स",
    follow: "फ़ॉलो करें",
    mythology: "हिंदू माइथोलॉजी",
    privacyPolicy: "Privacy Policy",
    cookieSettings: "Cookies Settings",
  },
  cookies: {
    region: "कुकी सूचना",
    notice: "हम यह समझने के लिए कुकीज़ का उपयोग करते हैं कि कौन से लेख पढ़े जाते हैं, और YouTube वीडियो दिखाने के लिए।",
    noticeChoice: "आप चुन सकते हैं।",
    privacyPolicy: "Privacy Policy",
    acceptAll: "सभी स्वीकार करें",
    essentialOnly: "सिर्फ़ ज़रूरी",
    settings: "सेटिंग्स",
    title: "कुकी सेटिंग्स",
    close: "बंद करें",
    essentialTitle: "ज़रूरी",
    essentialText: "साइट चलाने और आपकी यह पसंद याद रखने के लिए। बंद नहीं हो सकतीं।",
    alwaysOn: "हमेशा चालू",
    analyticsTitle: "एनालिटिक्स",
    analyticsText: "Google Analytics। कौन से लेख पढ़े जाते हैं, यह गिनने के लिए।",
    videoTitle: "वीडियो",
    videoText: "YouTube। बंद रखने पर वीडियो की जगह तस्वीर और YouTube का लिंक दिखेगा।",
    save: "पसंद सहेजें",
  },
  pagination: {
    label: "पेज",
    previous: "पिछला",
    next: "अगला",
    page: "पेज",
  },
  notFound: {
    metaTitle: "Page not found - BeyondZasya",
    title: "यह पृष्ठ नहीं मिला",
    message: "जो लिंक आपने खोला, वह मौजूद नहीं है या हटा दिया गया है।",
    home: "होम पर जाएँ",
  },
  seeAll: "सभी देखें",
};

export type SiteCopy = typeof hi;

const en: SiteCopy = {
  meta: {
    title: "Beyond Zasya | Mythology, Heritage and Culture",
    description: "Faith, stories and facts: fasts and festivals, temples, mythology and the latest news, grounded in research.",
  },
  nav: {
    explore: "Explore",
    mythology: "Mythology",
    heritage: "Heritage",
    culture: "Culture",
    vratKatha: "Vrat Katha",
    news: "News",
    videos: "Videos",
    about: "About us",
    stories: "Web Stories",
    storiesShort: "Stories",
    contact: "Contact",
  },
  subsections: {
    temples: "Temples",
    mythStories: "Stories",
    gods: "Hindu Gods and Goddesses",
    sacredSites: "Sacred Sites",
    legends: "Legends",
    books: "Books",
    festivals: "Festivals",
    rituals: "Rituals",
    symbols: "Symbols",
  },
  hubAll: {
    mythology: "All of Mythology",
    heritage: "All of Heritage",
    culture: "All of Culture",
  },
  header: {
    homeLabel: "Beyond Zasya, home",
    mainMenu: "Main menu",
    sections: "Sections",
    search: "Search",
    searchPlaceholder: "Search temples, stories, festivals",
    openMenu: "Open menu",
    menu: "Menu",
    closeMenu: "Close menu",
  },
  language: {
    group: "Language",
    switchToEnglish: "Switch language: English",
    switchToHindi: "हिं, Switch language: Hindi",
  },
  footer: {
    explore: "Explore",
    resources: "Resources",
    follow: "Follow us",
    mythology: "Hindu Mythology",
    privacyPolicy: "Privacy Policy",
    cookieSettings: "Cookie Settings",
  },
  cookies: {
    region: "Cookie notice",
    notice: "We use cookies to see which articles are read, and to show YouTube videos.",
    noticeChoice: "The choice is yours.",
    privacyPolicy: "Privacy Policy",
    acceptAll: "Accept all",
    essentialOnly: "Essential only",
    settings: "Settings",
    title: "Cookie settings",
    close: "Close",
    essentialTitle: "Essential",
    essentialText: "Needed to run the site and to remember this choice. They can't be turned off.",
    alwaysOn: "Always on",
    analyticsTitle: "Analytics",
    analyticsText: "Google Analytics, to count which articles are read.",
    videoTitle: "Video",
    videoText: "YouTube. When off, you'll see a picture and a link to YouTube in place of each video.",
    save: "Save choices",
  },
  pagination: {
    label: "Pages",
    previous: "Previous",
    next: "Next",
    page: "Page",
  },
  notFound: {
    metaTitle: "Page not found - BeyondZasya",
    title: "Page not found",
    message: "The link you opened doesn't exist or has been removed.",
    home: "Go to the home page",
  },
  seeAll: "See all",
};

export const SITE_COPY: Record<Lang, SiteCopy> = { hi, en };
