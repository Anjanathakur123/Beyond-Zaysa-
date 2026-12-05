const SITE = "https://beyondzasya.com";

export const LINKS = {
  site: SITE,
  home: "/",
  /** Local route (not on the WordPress site). */
  explore: "/explore/",
  stories: "/web-stories/",
  /** Local route. */
  news: "/news/",
  videos: "/videos/",
  vratKatha: "/vrat-katha/",
  about: "/about/",
  contact: "/contact/",
  privacyPolicy: "/privacy-policy/",
  /** Local category routes (same paths as the live site). */
  mythology: "/hindu-mythology/",
  heritage: "/heritage/",
  culture: "/culture/",
  instagram: "https://www.instagram.com/beyondzasya/",
  facebook: "https://www.facebook.com/beyondzasya/",
  youtube: "https://www.youtube.com/channel/UC6L8N24TotnLDVdxGKl7RZA",
} as const;

/** Hub sub-sections, shown under each hub in the mobile menu (labels as the cards show them). */
export const HUBS = [
  {
    label: "माइथोलॉजी",
    all: "सभी माइथोलॉजी",
    href: LINKS.mythology,
    children: [
      { label: "मंदिर", href: "/hindu-mythology/temples/" },
      { label: "कहानियाँ", href: "/hindu-mythology/stories/" },
      { label: "हिंदू देवी-देवता", href: "/hindu-mythology/gods/" },
    ],
  },
  {
    label: "हैरिटेज",
    all: "सभी हैरिटेज",
    href: LINKS.heritage,
    children: [
      { label: "पवित्र स्थल", href: "/heritage/sacred-sites/" },
      { label: "लेजेंड्स", href: "/heritage/legends/" },
      { label: "पुस्तकें", href: "/heritage/books/" },
    ],
  },
  {
    label: "कल्चर",
    all: "सभी कल्चर",
    href: LINKS.culture,
    children: [
      { label: "त्योहार", href: "/culture/festivals/" },
      { label: "रीति-रिवाज", href: "/culture/rituals/" },
      { label: "प्रतीक", href: "/culture/symbols/" },
    ],
  },
] as const;

/** Desktop main menu (Header board): the three hubs sit at the top level, not under एक्सप्लोर. */
export const NAV_LINKS = [
  { label: "एक्सप्लोर", href: LINKS.explore },
  { label: "माइथोलॉजी", href: LINKS.mythology },
  { label: "हैरिटेज", href: LINKS.heritage },
  { label: "कल्चर", href: LINKS.culture },
  { label: "व्रत कथा", href: LINKS.vratKatha },
  { label: "न्यूज़", href: LINKS.news },
  { label: "वीडियो", href: LINKS.videos },
  { label: "हमारे बारे में", href: LINKS.about },
] as const;

/** Mobile section strip under the header (M-Header board): web stories in place of About. */
export const STRIP_LINKS = [
  ...NAV_LINKS.slice(0, 7),
  { label: "स्टोरी", href: LINKS.stories },
] as const;

/**
 * Public contact email shown on /about. No public address is confirmed in the codebase (see the TODO in
 * app/contact/page.tsx), so this is empty and /about links to the contact form instead. Set it to show a mailto row.
 */
export const CONTACT_EMAIL = "";
