/**
 * Copy for loading / empty / error states. PLACEHOLDER Hindi: swap the strings here once the design board's copy is final.
 */
export const STATE_COPY = {
  loading: "लोड हो रहा है…",
  emptyTitle: "अभी यहाँ कुछ नहीं है",
  errorTitle: "सामग्री लोड नहीं हो सकी",
  errorHint: "कृपया थोड़ी देर बाद फिर कोशिश करें।",
  retry: "फिर से कोशिश करें",
  retrying: "कोशिश हो रही है…",
  audioUnavailable: "ऑडियो अभी उपलब्ध नहीं",
  audioNoText: "इस कथा को अभी सुना नहीं जा सकता।",
} as const;

export const EMPTY_COPY = {
  category: "इस श्रेणी में अभी कोई लेख नहीं है।",
  news: "अभी कोई खबर उपलब्ध नहीं है।",
  vrat: "इस श्रेणी में अभी कोई व्रत कथा नहीं है।",
  author: "इस लेखक के अभी कोई लेख प्रकाशित नहीं हुए हैं।",
  stories: "अभी कोई वेब स्टोरी उपलब्ध नहीं है।",
  videos: "अभी कोई वीडियो उपलब्ध नहीं है।",
  explore: "इस श्रेणी में अभी कोई लेख नहीं है।",
  more: "इस श्रेणी में अभी और कुछ नहीं है।",
  search: "के लिए कुछ नहीं मिला। कोई दूसरा शब्द आज़माएँ।",
  searchNoMatch: "कोई व्रत कथा नहीं मिली",
} as const;

/** Where an empty state sends the reader. A pillar hub is built at the call site from the route. */
export const HUB = {
  home: { href: "/", label: "होम पर लौटें" },
  vratKatha: { href: "/vrat-katha/", label: "सभी व्रत कथाएँ देखें" },
  explore: { href: "/explore/", label: "सभी लेख देखें" },
} as const;

/** A whole page failed to render (app/error.tsx, app/global-error.tsx). */
export const PAGE_ERROR_COPY = {
  title: "यह पृष्ठ अभी खुल नहीं सका",
  home: HUB.home,
} as const;

export const NEWSLETTER_COPY = {
  label: "ईमेल",
  placeholder: "अपना ईमेल लिखें",
  submit: "सब्सक्राइब करें",
  sending: "भेजा जा रहा है…",
  invalid: "पूरा ईमेल पता लिखें, जैसे naam@example.com",
  error: "अभी सब्सक्राइब नहीं हो पाया। कृपया थोड़ी देर बाद फिर कोशिश करें।",
  sentTitle: "सब्सक्राइब हो गया।",
  sentConfirm: "पुष्टि के लिए अपना इनबॉक्स देखें।",
  sentWeekly: "हर हफ्ते नई कथाएँ आपके इनबॉक्स में आएँगी।",
} as const;

/** Contact and newsletter forms: the rate limit, the captcha (lib/turnstile.ts) and the honeypot's hidden label. */
export const FORM_GUARD_COPY = {
  rateLimited: "बहुत कम समय में कई बार भेजा गया है। कृपया थोड़ी देर बाद फिर कोशिश करें।",
  captchaFailed: "सुरक्षा जाँच पूरी नहीं हुई। कृपया जाँच पूरी करके दोबारा भेजें।",
  captchaUnavailable: "सुरक्षा जाँच अभी नहीं हो सकी। कृपया थोड़ी देर बाद फिर कोशिश करें।",
  honeypotLabel: "इसे खाली छोड़ें",
} as const;
