import type { SiteCopy } from "@/lib/site-copy";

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
  search: "/search/",
  /** Local category routes (same paths as the live site). */
  mythology: "/hindu-mythology/",
  heritage: "/heritage/",
  culture: "/culture/",
  instagram: "https://www.instagram.com/beyondzasya/",
  facebook: "https://www.facebook.com/beyondzasya/",
  youtube: "https://www.youtube.com/channel/UC6L8N24TotnLDVdxGKl7RZA",
} as const;

/** A label key of the main sections (SITE_COPY[lang].nav in lib/site-copy.ts). */
export type NavKey = keyof SiteCopy["nav"];

/** A menu link: where it goes and which label it shows. */
export type NavLink = { href: string; label: NavKey };

/**
 * Hub sub-sections, shown under each hub in the mobile menu. Labels are SITE_COPY[lang].nav[key] for the hub,
 * .hubAll[key] for its "all" link and .subsections[child key] for each sub-section.
 */
export const HUBS = [
  {
    key: "mythology",
    href: LINKS.mythology,
    children: [
      { key: "temples", href: "/hindu-mythology/temples/" },
      { key: "mythStories", href: "/hindu-mythology/stories/" },
      { key: "gods", href: "/hindu-mythology/gods/" },
    ],
  },
  {
    key: "heritage",
    href: LINKS.heritage,
    children: [
      { key: "sacredSites", href: "/heritage/sacred-sites/" },
      { key: "legends", href: "/heritage/legends/" },
      { key: "books", href: "/heritage/books/" },
    ],
  },
  {
    key: "culture",
    href: LINKS.culture,
    children: [
      { key: "festivals", href: "/culture/festivals/" },
      { key: "rituals", href: "/culture/rituals/" },
      { key: "symbols", href: "/culture/symbols/" },
    ],
  },
] as const satisfies readonly { key: keyof SiteCopy["hubAll"]; href: string; children: readonly { key: keyof SiteCopy["subsections"]; href: string }[] }[];

/** Desktop main menu (Header board): the three hubs sit at the top level, not under Explore. */
export const NAV_LINKS: readonly NavLink[] = [
  { label: "explore", href: LINKS.explore },
  { label: "mythology", href: LINKS.mythology },
  { label: "heritage", href: LINKS.heritage },
  { label: "culture", href: LINKS.culture },
  { label: "vratKatha", href: LINKS.vratKatha },
  { label: "news", href: LINKS.news },
  { label: "videos", href: LINKS.videos },
  { label: "about", href: LINKS.about },
];

/** Mobile section strip under the header (M-Header board): web stories in place of About. */
export const STRIP_LINKS: readonly NavLink[] = [...NAV_LINKS.slice(0, 7), { label: "storiesShort", href: LINKS.stories }];

/** Mobile menu (MobileMenu board): the links below the hubs. */
export const MENU_LINKS: readonly NavLink[] = [
  { label: "vratKatha", href: LINKS.vratKatha },
  { label: "news", href: LINKS.news },
  { label: "videos", href: LINKS.videos },
  { label: "stories", href: LINKS.stories },
  { label: "about", href: LINKS.about },
];

/**
 * Public contact email shown on /about. No public address is confirmed in the codebase (see the TODO in
 * app/contact/page.tsx), so this is empty and /about links to the contact form instead. Set it to show a mailto row.
 */
export const CONTACT_EMAIL = "";
