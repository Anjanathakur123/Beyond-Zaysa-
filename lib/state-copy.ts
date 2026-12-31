import { localHref, type Lang } from "./english-path.ts";

/**
 * Copy for loading / empty / error states. PLACEHOLDER Hindi: swap the strings here once the design board's copy is final.
 */
const STATE_COPY_HI = {
  loading: "लोड हो रहा है…",
  emptyTitle: "अभी यहाँ कुछ नहीं है",
  errorTitle: "सामग्री लोड नहीं हो सकी",
  errorHint: "कृपया थोड़ी देर बाद फिर कोशिश करें।",
  retry: "फिर से कोशिश करें",
  retrying: "कोशिश हो रही है…",
  audioUnavailable: "ऑडियो अभी उपलब्ध नहीं",
  audioNoText: "इस कथा को अभी सुना नहीं जा सकता।",
};

export const STATE_COPY: Record<Lang, typeof STATE_COPY_HI> = {
  hi: STATE_COPY_HI,
  en: {
    loading: "Loading…",
    emptyTitle: "Nothing here yet",
    errorTitle: "This content couldn't be loaded",
    errorHint: "Please try again in a little while.",
    retry: "Try again",
    retrying: "Trying again…",
    audioUnavailable: "Audio not available yet",
    audioNoText: "This story can't be listened to yet.",
  },
};

export const EMPTY_COPY: Record<Lang, {
  category: string;
  news: string;
  vrat: string;
  author: string;
  stories: string;
  videos: string;
  explore: string;
  more: string;
  search: (query: string) => string;
  searchNoMatch: string;
}> = {
  hi: {
    category: "इस श्रेणी में अभी कोई लेख नहीं है।",
    news: "अभी कोई खबर उपलब्ध नहीं है।",
    vrat: "इस श्रेणी में अभी कोई व्रत कथा नहीं है।",
    author: "इस लेखक के अभी कोई लेख प्रकाशित नहीं हुए हैं।",
    stories: "अभी कोई वेब स्टोरी उपलब्ध नहीं है।",
    videos: "अभी कोई वीडियो उपलब्ध नहीं है।",
    explore: "इस श्रेणी में अभी कोई लेख नहीं है।",
    more: "इस श्रेणी में अभी और कुछ नहीं है।",
    search: (query) => `“${query}” के लिए कुछ नहीं मिला। कोई दूसरा शब्द आज़माएँ।`,
    searchNoMatch: "कोई व्रत कथा नहीं मिली",
  },
  en: {
    category: "There are no articles in this category yet.",
    news: "No news is available right now.",
    vrat: "There are no vrat kathas in this category yet.",
    author: "This author hasn't published any articles yet.",
    stories: "No web stories are available yet.",
    videos: "No videos are available yet.",
    explore: "There are no articles in this category yet.",
    more: "There is nothing more in this category yet.",
    search: (query) => `Nothing found for “${query}”. Try another word.`,
    searchNoMatch: "No vrat katha found",
  },
};

/** Where an empty state sends the reader (an unprefixed path: StateEmpty makes it a link of the page's language). A pillar hub is built at the call site from the route. */
export const HUB: Record<Lang, Record<"home" | "vratKatha" | "explore", { href: string; label: string }>> = {
  hi: {
    home: { href: "/", label: "होम पर लौटें" },
    vratKatha: { href: "/vrat-katha/", label: "सभी व्रत कथाएँ देखें" },
    explore: { href: "/explore/", label: "सभी लेख देखें" },
  },
  en: {
    home: { href: "/", label: "Back to the home page" },
    vratKatha: { href: "/vrat-katha/", label: "See all vrat kathas" },
    explore: { href: "/explore/", label: "See all articles" },
  },
};

/** A whole page failed to render (app/[lang]/error.tsx, app/global-error.tsx). */
export const PAGE_ERROR_COPY: Record<Lang, { title: string; home: { href: string; label: string } }> = {
  hi: {
    title: "यह पृष्ठ अभी खुल नहीं सका",
    home: HUB.hi.home,
  },
  en: {
    title: "This page couldn't be opened right now",
    home: { href: localHref(HUB.en.home.href, "en"), label: "Back to the home page" },
  },
};

/**
 * The /en/ page of an article that has no English version yet, or whose English can't be read right now (then the
 * page shows STATE_COPY.en's error with the `readHindi` link). English, because English readers are the ones who land on it.
 */
export const ENGLISH_UNAVAILABLE_COPY = {
  title: "Not yet available in English",
  message: "This article has not been translated into English yet. You can read it with Google Translate, or in the original Hindi.",
  readWithGoogleTranslate: "Read with Google Translate",
  readHindi: "Read in Hindi",
} as const;

/** The newsletter band and its form, per language. `typo` is the message for a mistyped domain, with the suggested address. */
export const NEWSLETTER_COPY: Record<Lang, {
  title: string;
  intro: string;
  formLabel: string;
  label: string;
  placeholder: string;
  submit: string;
  sending: string;
  invalid: string;
  typo: (suggestion: string) => string;
  unknownDomain: string;
  error: string;
  sentTitle: string;
  sentConfirm: string;
  sentWeekly: string;
}> = {
  hi: {
    title: "धर्म, कथा और तथ्य, हर हफ्ते आपके इनबॉक्स में",
    intro: "व्रत-त्योहार, मंदिर, माइथोलॉजी और ट्रेंडिंग खबरें। सब शोध-आधारित।",
    formLabel: "न्यूज़लेटर",
    label: "ईमेल",
    placeholder: "अपना ईमेल लिखें",
    submit: "सब्सक्राइब करें",
    sending: "भेजा जा रहा है…",
    invalid: "पूरा ईमेल पता लिखें, जैसे naam@example.com",
    typo: (suggestion) => `ईमेल पता जाँच लें। क्या आपका मतलब ${suggestion} है?`,
    unknownDomain: "यह ईमेल पता सही नहीं लगता। @ के बाद का हिस्सा जाँच लें।",
    error: "अभी सब्सक्राइब नहीं हो पाया। कृपया थोड़ी देर बाद फिर कोशिश करें।",
    sentTitle: "सब्सक्राइब हो गया।",
    sentConfirm: "पुष्टि के लिए अपना इनबॉक्स देखें।",
    sentWeekly: "हर हफ्ते नई कथाएँ आपके इनबॉक्स में आएँगी।",
  },
  en: {
    title: "Faith, stories and facts, in your inbox every week",
    intro: "Fasts and festivals, temples, mythology and the latest news. All of it researched.",
    formLabel: "Newsletter",
    label: "Email",
    placeholder: "Enter your email",
    submit: "Subscribe",
    sending: "Sending…",
    invalid: "Enter the full email address, like name@example.com",
    typo: (suggestion) => `Please check the email address. Did you mean ${suggestion}?`,
    unknownDomain: "This email address doesn't look right. Please check the part after the @.",
    error: "We couldn't subscribe you just now. Please try again in a little while.",
    sentTitle: "You're subscribed.",
    sentConfirm: "Check your inbox to confirm.",
    sentWeekly: "New stories will reach your inbox every week.",
  },
};

/** Contact and newsletter forms: the rate limit and the captcha (keyed by FormRefusal, lib/submission-guard.ts), and the honeypot's hidden label. */
export const FORM_GUARD_COPY: Record<Lang, { rateLimited: string; captchaFailed: string; captchaUnavailable: string; honeypotLabel: string }> = {
  hi: {
    rateLimited: "बहुत कम समय में कई बार भेजा गया है। कृपया थोड़ी देर बाद फिर कोशिश करें।",
    captchaFailed: "सुरक्षा जाँच पूरी नहीं हुई। कृपया जाँच पूरी करके दोबारा भेजें।",
    captchaUnavailable: "सुरक्षा जाँच अभी नहीं हो सकी। कृपया थोड़ी देर बाद फिर कोशिश करें।",
    honeypotLabel: "इसे खाली छोड़ें",
  },
  en: {
    rateLimited: "This has been sent too many times in a short while. Please try again a little later.",
    captchaFailed: "The security check wasn't completed. Please complete it and send again.",
    captchaUnavailable: "The security check couldn't run just now. Please try again in a little while.",
    honeypotLabel: "Leave this empty",
  },
};
