import type { Lang } from "./english-path.ts";

/**
 * The words of the site's pages (category archives, news, explore, search, videos, web stories, author, contact,
 * privacy), per page language. The Hindi values are the strings the Hindi pages have always shown; the English page
 * (/en/) uses the other column. The About page and the vrat katha pages keep theirs next to their data
 * (app/[lang]/about/content.ts, lib/vrat-copy.ts). Plain module, so node:test can load it.
 */

/** Words shared by every list of articles. */
export const LIST_COPY: Record<Lang, { articleCount: (total: number) => string; moreArticles: string; moreResults: string }> = {
  hi: { articleCount: (total) => `${total} लेख`, moreArticles: "और लेख देखें", moreResults: "और नतीजे देखें" },
  en: { articleCount: (total) => `${total} articles`, moreArticles: "See more articles", moreResults: "See more results" },
};

/** The head of a page: its <title> and meta description. */
type Head = { title: string; description: string };

/** The section hubs and the category listings. */
export const CATEGORY_PAGE_COPY: Record<
  Lang,
  {
    latest: string;
    intro: string;
    readMore: string;
    readLess: string;
    /** Accessible name of the tab row of a category's subtopics. */
    topics: (pillar: string) => string;
    backTo: (pillar: string) => string;
    allOf: (label: string, total: number) => string;
    seeAll: string;
    latestVideo: string;
    watchNewTab: string;
    allVideos: string;
  }
> = {
  hi: {
    latest: "नए लेख",
    intro: "परिचय",
    readMore: "और पढ़ें",
    readLess: "कम पढ़ें",
    topics: (pillar) => `${pillar} के विषय`,
    backTo: (pillar) => `${pillar} पर लौटें`,
    allOf: (label, total) => `${label} के सभी ${total} लेख`,
    seeAll: "सभी लेख देखें",
    latestVideo: "लेटेस्ट वीडियो",
    watchNewTab: "(YouTube पर नए टैब में खुलेगा)",
    allVideos: "सभी वीडियो देखें",
  },
  en: {
    latest: "Latest articles",
    intro: "Introduction",
    readMore: "Read more",
    readLess: "Read less",
    topics: (pillar) => `Topics in ${pillar}`,
    backTo: (pillar) => `Back to ${pillar}`,
    allOf: (label, total) => `All ${total} ${label} articles`,
    seeAll: "See all articles",
    latestVideo: "Latest video",
    watchNewTab: "(opens in a new tab on YouTube)",
    allVideos: "See all videos",
  },
};

/** One-line description of each subtopic on its pillar's hub page. */
export const SUBTOPIC_DESC: Record<Lang, Record<string, string>> = {
  hi: {
    temples: "हिमाचल और देश भर के मंदिरों का इतिहास, कथा और यात्रा गाइड।",
    stories: "कहानियाँ जो मंदिरों की उत्पत्ति और माइथोलॉजी बताती हैं।",
    gods: "देवता, उनके रूप और उनसे जुड़ी मान्यताएँ।",
    "sacred-sites": "पवित्र तीर्थ, धाम और स्थान जिनसे आस्था और इतिहास जुड़े हैं।",
    legends: "पौराणिक नायक और महापुरुष, उनका जीवन और उनकी गाथाएँ।",
    books: "धर्म, इतिहास और संस्कृति पर पढ़ने लायक ग्रंथ और पुस्तकें।",
    festivals: "त्योहारों की कथा, महत्व और उन्हें मनाने की परंपराएँ।",
    symbols: "धार्मिक प्रतीकों का अर्थ और उनके पीछे की मान्यताएँ।",
    rituals: "पूजा-पाठ, संस्कार और रीति-रिवाज, उनका तरीका और महत्व।",
  },
  en: {
    temples: "The history, katha and travel guides of temples in Himachal and across the country.",
    stories: "Stories that tell how temples began and explain the mythology.",
    gods: "The gods, their forms and the beliefs tied to them.",
    "sacred-sites": "Sacred tirthas, dhams and places tied to faith and history.",
    legends: "Mythological heroes and great figures, their lives and their stories.",
    books: "Texts and books on dharma, history and culture worth reading.",
    festivals: "The katha and significance of festivals, and the traditions of celebrating them.",
    symbols: "The meaning of religious symbols and the beliefs behind them.",
    rituals: "Worship, samskaras and customs, their method and significance.",
  },
};

export const NEWS_PAGE_COPY: Record<Lang, { meta: Head; name: string; heading: string; tagline: string; latestPosts: string }> = {
  hi: {
    meta: { title: "न्यूज़ - BeyondZasya", description: "धर्म, संस्कृति और विरासत से जुड़ी ताज़ा खबरें।" },
    name: "न्यूज़",
    heading: "लेटेस्ट न्यूज़",
    tagline: "त्योहार, व्रत, मुहूर्त और धर्म से जुड़ी आज की ताज़ा खबरें।",
    latestPosts: "लेटेस्ट पोस्ट",
  },
  en: {
    meta: { title: "News - BeyondZasya", description: "The latest news on religion, culture and heritage." },
    name: "News",
    heading: "Latest News",
    tagline: "Today's fresh news on festivals, vrats, muhurats and religion.",
    latestPosts: "Latest posts",
  },
};

export const EXPLORE_COPY: Record<
  Lang,
  {
    meta: Head;
    name: string;
    tagline: string;
    sortLabel: string;
    categoryLabel: string;
    sorts: { new: string; popular: string };
    all: string;
    shown: (shown: number, total: number) => string;
  }
> = {
  hi: {
    meta: { title: "Explore - BeyondZasya", description: "माइथोलॉजी, हैरिटेज और कल्चर के सभी लेख एक जगह।" },
    name: "एक्सप्लोर",
    tagline: "माइथोलॉजी, हैरिटेज और कल्चर के सभी लेख एक जगह।",
    sortLabel: "क्रम",
    categoryLabel: "श्रेणी",
    sorts: { new: "नया", popular: "सबसे लोकप्रिय" },
    all: "सभी",
    shown: (shown, total) => `${total} में से ${shown} लेख`,
  },
  en: {
    meta: { title: "Explore - BeyondZasya", description: "All articles on mythology, heritage and culture in one place." },
    name: "Explore",
    tagline: "All articles on mythology, heritage and culture in one place.",
    sortLabel: "Sort",
    categoryLabel: "Category",
    sorts: { new: "Latest", popular: "Most popular" },
    all: "All",
    shown: (shown, total) => `${shown} of ${total} articles`,
  },
};

export const SEARCH_COPY: Record<
  Lang,
  {
    meta: { title: string };
    name: string;
    results: (query: string) => string;
    placeholder: string;
    found: (total: number) => string;
    prompt: string;
  }
> = {
  hi: {
    meta: { title: "खोजें - BeyondZasya" },
    name: "खोजें",
    results: (query) => `“${query}” के नतीजे`,
    placeholder: "मंदिर, कथा, त्योहार खोजें",
    found: (total) => `${total} नतीजे मिले`,
    prompt: "मंदिर, व्रत कथा, त्योहार या देवी-देवता का नाम लिखकर खोजें।",
  },
  en: {
    meta: { title: "Search - BeyondZasya" },
    name: "Search",
    results: (query) => `Results for “${query}”`,
    placeholder: "Search temples, kathas, festivals",
    found: (total) => `${total} results found`,
    prompt: "Search by typing the name of a temple, vrat katha, festival or deity.",
  },
};

export const VIDEOS_PAGE_COPY: Record<
  Lang,
  { meta: Head; name: string; heading: string; searchLabel: string; newVideo: string; watch: string; none: string }
> = {
  hi: {
    meta: { title: "Videos - BeyondZasya", description: "सभी वीडियो - BeyondZasya YouTube चैनल के नवीनतम वीडियो।" },
    name: "वीडियो",
    heading: "सभी वीडियो",
    searchLabel: "वीडियो खोजें",
    newVideo: "नया वीडियो",
    watch: "YouTube पर देखें",
    none: "कोई वीडियो नहीं मिला।",
  },
  en: {
    meta: { title: "Videos - BeyondZasya", description: "All videos: the latest from the BeyondZasya YouTube channel." },
    name: "Videos",
    heading: "All Videos",
    searchLabel: "Search videos",
    newVideo: "New video",
    watch: "Watch on YouTube",
    none: "No videos found.",
  },
};

export const STORIES_PAGE_COPY: Record<Lang, { meta: Head; name: string; heading: string; tagline: string }> = {
  hi: {
    meta: {
      title: "Discover Trending Web Stories | Indian Temples, Festivals & Hindu Mythology - BeyondZasya",
      description:
        "Discover Web Stories: Dive into Hindu mythology, temples across India, major festivals, gods & goddesses legends, and cultural heritage in engaging visual format.",
    },
    name: "वेब स्टोरी",
    heading: "वेब स्टोरीज़",
    tagline: "मंदिर, त्योहार और माइथोलॉजी, एक मिनट की तस्वीरों वाली कहानियों में। टैप करें और आगे बढ़ते जाएँ।",
  },
  en: {
    meta: {
      title: "Discover Trending Web Stories | Indian Temples, Festivals & Hindu Mythology - BeyondZasya",
      description:
        "Discover Web Stories: Dive into Hindu mythology, temples across India, major festivals, gods & goddesses legends, and cultural heritage in engaging visual format.",
    },
    name: "Web Stories",
    heading: "Web Stories",
    tagline: "Temples, festivals and mythology in one-minute stories told in pictures. Tap to move on.",
  },
};

export const AUTHOR_PAGE_COPY: Record<Lang, { label: string; articles: string; fallbackDescription: (name: string) => string }> = {
  hi: { label: "लेखक", articles: "लेख", fallbackDescription: (name) => `${name} के Beyond Zasya पर लिखे सभी लेख।` },
  en: { label: "Author", articles: "Articles", fallbackDescription: (name) => `All the articles ${name} has written on Beyond Zasya.` },
};

export const PRIVACY_PAGE_COPY: Record<Lang, { meta: Head; lastUpdated: string; onThisPage: string }> = {
  hi: {
    meta: {
      title: "Privacy Policy - BeyondZasya",
      description: "Beyond Zasya आपकी कौन-सी जानकारी लेता है, उसका क्या करता है और आपके क्या अधिकार हैं, यह सब सीधे शब्दों में।",
    },
    lastUpdated: "आख़िरी अपडेट:",
    onThisPage: "इस पेज में",
  },
  en: {
    meta: {
      title: "Privacy Policy - BeyondZasya",
      description: "What information Beyond Zasya collects, what it does with it and what rights you have, in plain words.",
    },
    lastUpdated: "Last updated:",
    onThisPage: "On this page",
  },
};

/** The contact topics, as ids; the Hindi labels also name the topic in the email the team receives. */
export const CONTACT_TOPICS = ["correction", "suggestion", "collaboration", "other"] as const;
export type ContactTopic = (typeof CONTACT_TOPICS)[number];

export const CONTACT_COPY: Record<
  Lang,
  {
    meta: Head;
    name: string;
    heading: string;
    tagline: string;
    infoLabel: string;
    address: string;
    social: string;
    form: string;
    trap: string;
    nameLabel: string;
    emailLabel: string;
    emailPlaceholder: string;
    emailHint: string;
    topicLabel: string;
    topics: Record<ContactTopic, string>;
    messageLabel: string;
    send: string;
    sending: string;
    consentBefore: string;
    consentLink: string;
    consentAfter: string;
    sentTitle: string;
    sentBody: string;
    errors: { name: string; email: string; topic: string; message: string };
    sendFailed: string;
  }
> = {
  hi: {
    meta: {
      title: "संपर्क करें - BeyondZasya",
      description: "Beyond Zasya से संपर्क करें: लेख में सुधार, मंदिर या कथा का सुझाव, या साथ काम करने की बात।",
    },
    name: "संपर्क",
    heading: "संपर्क करें",
    tagline: "किसी लेख में सुधार, किसी मंदिर या कथा का सुझाव, या साथ काम करने की बात। नीचे लिखें।",
    infoLabel: "संपर्क जानकारी",
    address: "पता",
    social: "सोशल",
    form: "संपर्क फ़ॉर्म",
    trap: "इसे खाली छोड़ें",
    nameLabel: "नाम",
    emailLabel: "ईमेल",
    emailPlaceholder: "naam@example.com",
    emailHint: "जवाब इसी पते पर आएगा।",
    topicLabel: "विषय",
    topics: { correction: "लेख में सुधार", suggestion: "नए लेख या कथा का सुझाव", collaboration: "साथ काम करना", other: "कुछ और" },
    messageLabel: "संदेश",
    send: "संदेश भेजें",
    sending: "भेजा जा रहा है",
    consentBefore: "भेजने पर आप हमारी",
    consentLink: "Privacy Policy",
    consentAfter: " से सहमत होते हैं।",
    sentTitle: "संदेश भेज दिया गया।",
    sentBody: "हम जल्द ही आपके ईमेल पर जवाब देंगे।",
    errors: {
      name: "अपना नाम लिखें",
      email: "पूरा ईमेल पता लिखें, जैसे naam@example.com",
      topic: "एक विषय चुनें",
      message: "अपना संदेश लिखें",
    },
    sendFailed: "संदेश अभी नहीं भेजा जा सका। कृपया बाद में कोशिश करें।",
  },
  en: {
    meta: {
      title: "Contact Us - BeyondZasya",
      description: "Contact Beyond Zasya: a correction to an article, a suggestion for a temple or katha, or a proposal to work together.",
    },
    name: "Contact",
    heading: "Contact us",
    tagline: "A correction to an article, a suggestion for a temple or katha, or a proposal to work together. Write below.",
    infoLabel: "Contact information",
    address: "Address",
    social: "Social",
    form: "Contact form",
    trap: "Leave this empty",
    nameLabel: "Name",
    emailLabel: "Email",
    emailPlaceholder: "name@example.com",
    emailHint: "The reply will come to this address.",
    topicLabel: "Topic",
    topics: { correction: "A correction to an article", suggestion: "A suggestion for a new article or katha", collaboration: "Working together", other: "Something else" },
    messageLabel: "Message",
    send: "Send message",
    sending: "Sending",
    consentBefore: "By sending, you agree to our",
    consentLink: "Privacy Policy",
    consentAfter: ".",
    sentTitle: "Your message has been sent.",
    sentBody: "We will reply to your email soon.",
    errors: {
      name: "Enter your name",
      email: "Enter the full email address, like name@example.com",
      topic: "Choose a topic",
      message: "Enter your message",
    },
    sendFailed: "Your message could not be sent right now. Please try again later.",
  },
};
