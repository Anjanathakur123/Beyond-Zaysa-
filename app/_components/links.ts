const SITE = "https://beyondzasya.com";

export const LINKS = {
  site: SITE,
  home: "/",
  /** Local route (not on the WordPress site). */
  explore: "/explore",
  stories: "/web-stories",
  /** Local route. */
  news: "/news",
  videos: "/videos",
  vratKatha: "/vrat-katha",
  about: "/about",
  contact: "/contact",
  privacyPolicy: "/privacy-policy",
  /** Local category routes (same paths as the live site). */
  mythology: "/hindu-mythology",
  heritage: "/heritage",
  culture: "/culture",
  instagram: "https://www.instagram.com/beyondzasya/",
  facebook: "https://www.facebook.com/beyondzasya/",
  youtube: "https://www.youtube.com/channel/UC6L8N24TotnLDVdxGKl7RZA",
} as const;

export const EXPLORE_LINKS = [
  { label: "माइथोलॉजी", href: LINKS.mythology },
  { label: "हैरिटेज", href: LINKS.heritage },
  { label: "कल्चर", href: LINKS.culture },
] as const;

export const NAV_LINKS = [
  { label: "Vrat Katha", href: LINKS.vratKatha },
  { label: "News", href: LINKS.news },
  { label: "Videos", href: LINKS.videos },
  { label: "About Us", href: LINKS.about },
  { label: "Contact", href: LINKS.contact },
] as const;

/**
 * Public contact email shown on /about. No public address is confirmed in the codebase (see the TODO in
 * app/contact/page.tsx), so this is empty and /about links to the contact form instead. Set it to show a mailto row.
 */
export const CONTACT_EMAIL = "";
