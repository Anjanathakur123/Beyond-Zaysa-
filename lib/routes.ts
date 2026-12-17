/**
 * Category route map. Paths mirror the live WordPress permalinks so the same URLs work here.
 * `/heritage/<x>` can be a sub-category OR a post, so callers check this map first.
 */

export const SITE_ORIGIN = "https://beyondzasya.com";
/** Hero images are served from this app (public/images/heroes), not from the WordPress uploads folder. */
const HEROES = "/images/heroes";

export type CategoryRoute = {
  /** Path without leading slash, e.g. "hindu-mythology/temples". */
  path: string;
  id: number;
  /** WP category slug. */
  slug: string;
  /** Name as WP returns it (shown on card pills and filter pills). */
  name: string;
  /** Hero image used by the live archive. */
  hero: string;
  parent: string | null;
  children: string[];
};

const pillar = (path: string, id: number, slug: string, name: string, hero: string, children: string[]): CategoryRoute => ({
  path,
  id,
  slug,
  name,
  hero: `${HEROES}/${hero}`,
  parent: null,
  children,
});

const sub = (path: string, id: number, slug: string, name: string, hero: string, parent: string): CategoryRoute => ({
  path,
  id,
  slug,
  name,
  hero: `${HEROES}/${hero}`,
  parent,
  children: [],
});

const LIST: CategoryRoute[] = [
  pillar("hindu-mythology", 6, "mythology", "Hindu Mythology", "1.webp", [
    "hindu-mythology/gods",
    "hindu-mythology/stories",
    "hindu-mythology/temples",
  ]),
  sub("hindu-mythology/temples", 12, "temples", "Temples", "5.webp", "hindu-mythology"),
  sub("hindu-mythology/stories", 9, "stories", "Stories", "Stories.webp", "hindu-mythology"),
  sub("hindu-mythology/gods", 10, "gods", "Hindu Devi Devta", "gods.webp", "hindu-mythology"),
  pillar("heritage", 7, "heritage", "Heritage", "Heritage.webp", [
    "heritage/books",
    "heritage/legends",
    "heritage/sacred-sites",
  ]),
  sub("heritage/sacred-sites", 16, "sacred-sites", "Sacred Sites", "sacred-sites.webp", "heritage"),
  sub("heritage/legends", 11, "legends", "लेजेंड्स", "Legends.webp", "heritage"),
  sub("heritage/books", 15, "books", "Books", "Books.webp", "heritage"),
  pillar("culture", 8, "culture", "Culture", "culture.webp", [
    "culture/festivals",
    "culture/rituals",
    "culture/symbols",
  ]),
  sub("culture/festivals", 13, "festivals", "Festivals", "Festivals.webp", "culture"),
  sub("culture/symbols", 17, "symbols", "Symbols", "symbols.webp", "culture"),
  sub("culture/rituals", 14, "rituals", "Rituals", "Rituals.webp", "culture"),
];

export const CATEGORY_ROUTES: Record<string, CategoryRoute> = Object.fromEntries(LIST.map((c) => [c.path, c]));

export const NEWS = {
  path: "news",
  id: 230,
  slug: "news",
  name: "News",
  hero: `${HEROES}/mythology.webp`,
} as const;

/**
 * Vrat katha category archives. Same root-level paths as the live site; the content is the `vrat-katha`
 * custom post type filtered by `categories=<id>`. (Ekadashi, category 243, is a single vrat katha page on the live
 * site at /vrat-katha/ekadashi-vrat-katha, not an archive.)
 */
export type VratRoute = {
  path: string;
  id: number;
  /** Live <title>. */
  title: string;
  /** Hero heading. */
  heading: string;
  /** Section heading above the cards. */
  section: string;
  /** Trusted hero copy (from the live page). */
  desc: string;
  /** Live hero background (same illustration as /vrat-katha). */
  hero: string;
};

const VRAT_HERO = `${HEROES}/vrat-katha.webp`;

const VRAT_LIST: VratRoute[] = [
  {
    path: "weekly-vrat-katha",
    id: 225,
    title: "Weekly Vrat Katha - BeyondZasya",
    heading: "साप्ताहिक व्रत कथा",
    section: "साप्ताहिक व्रत",
    desc: "सनातन धर्म में सप्ताह के प्रत्येक दिन किसी न किसी देवी-देवता को समर्पित है। Weekly Vrat Katha पढ़ने से व्रत का पूरा फल मिलता है और भक्तों को मनोवांछित फल, सुख-समृद्धि की प्राप्ति होती है। यहाँ सातों दिनों की सम्पूर्ण व्रत कथा पूजा विधि और व्रत के महत्व के साथ दी गई है। चाहे आप किसी एक दिन का व्रत रखते हों या पूरे सप्ताह की कथाएं पढ़ना चाहते हों सभी कथाएं यहाँ उपलब्ध हैं।",
    hero: VRAT_HERO,
  },
  {
    path: "masik-vrat-katha",
    id: 242,
    title: "Masik Vrat Katha Collection | मासिक व्रत कथा संग्रह | सभी मासिक व्रत कथाएँ हिंदी में",
    heading: "मासिक व्रत कथा",
    section: "मासिक व्रत कथा",
    desc: "<strong>मासिक व्रत कथाएँ</strong> हिंदू धर्म में प्रत्येक माह किए जाने वाले विभिन्न व्रतों की पौराणिक कथाओं, धार्मिक महत्व और पूजा-विधि का संग्रह हैं।",
    hero: VRAT_HERO,
  },
  {
    path: "amavasya-vrat-katha",
    id: 248,
    title: "Amavasya Vrat Katha - BeyondZasya",
    heading: "अमावस्या व्रत कथा",
    section: "अमावस्या व्रत कथा",
    desc: "<strong>अमावस्या व्रत कथा</strong> हिंदू धर्म में अत्यंत महत्वपूर्ण मानी जाती है। इस कथा में पितरों के तर्पण, दान-पुण्य, भगवान विष्णु की उपासना तथा धर्ममय जीवन के महत्व का वर्णन किया गया है। श्रद्धापूर्वक अमावस्या व्रत करने से पितृदोष दूर होता है, सुख-समृद्धि बढ़ती है और परिवार में शांति एवं मंगल बना रहता है।",
    hero: VRAT_HERO,
  },
  {
    path: "special-festivals-vrat-katha",
    id: 227,
    title: "Special Festivals Vrat Katha - BeyondZasya",
    heading: "विशेष पर्वों पर व्रत कथाएँ",
    section: "विशेष पर्वों पर व्रत कथाएँ",
    desc: "<strong>विशेष पर्वों पर व्रत कथाएँ</strong> भारतीय संस्कृति और धार्मिक परंपराओं का महत्वपूर्ण हिस्सा हैं। ये कथाएँ विभिन्न त्योहारों एवं व्रतों के महत्व, उनकी उत्पत्ति तथा उनसे जुड़ी मान्यताओं का वर्णन करती हैं। इनका श्रवण और पाठ श्रद्धा, भक्ति, सकारात्मकता तथा आध्यात्मिक जागरूकता को बढ़ाने में सहायक माना जाता है।",
    hero: VRAT_HERO,
  },
  {
    path: "navratri-vrat-katha",
    id: 244,
    title: "Navratri Vrat Katha - BeyondZasya",
    heading: "नवरात्रि की दैनिक कथाएँ",
    section: "नवरात्रि की दैनिक कथाएँ",
    desc: "<strong>नवरात्रि की दैनिक कथाएँ</strong> माँ दुर्गा के नौ स्वरूपों की महिमा, उनकी दिव्य शक्तियों और भक्तों पर होने वाली कृपा का वर्णन करती हैं। नवरात्रि के प्रत्येक दिन की कथा श्रद्धा, भक्ति, साहस और धर्म के मार्ग पर चलने की प्रेरणा देती है तथा आध्यात्मिक उन्नति का संदेश प्रदान करती है।",
    hero: VRAT_HERO,
  },
  {
    path: "special-sadhana-vrat-katha",
    id: 249,
    title: "Special Sadhana Vrat Katha - BeyondZasya",
    heading: "विशेष साधना व्रत कथाएँ",
    section: "विशेष साधना व्रत कथाएँ",
    desc: "<strong>विशेष साधना व्रत कथाएँ</strong> आध्यात्मिक साधना, तप, भक्ति और आत्मिक उन्नति से जुड़ी प्रेरणादायक कथाओं का संग्रह हैं। ये कथाएँ विभिन्न व्रतों और साधनाओं के महत्व, उनके नियमों तथा प्राप्त होने वाले आध्यात्मिक और लौकिक फलों का वर्णन करती हैं, जिससे श्रद्धालुओं को साधना मार्ग पर आगे बढ़ने की प्रेरणा मिलती है।",
    hero: VRAT_HERO,
  },
];

export const VRAT_ROUTES: Record<string, VratRoute> = Object.fromEntries(VRAT_LIST.map((v) => [v.path, v]));

export function getVratRoute(path: string): VratRoute | undefined {
  return Object.prototype.hasOwnProperty.call(VRAT_ROUTES, path) ? VRAT_ROUTES[path] : undefined;
}

export function allVratRoutes(): VratRoute[] {
  return VRAT_LIST;
}

/** Single-segment paths that are (or will be) static routes and must never resolve through the catch-all. */
export const RESERVED_ROOT = new Set(["explore", "vrat-katha", "videos", "about", "contact", "privacy-policy", "web-stories", "author", "feed", "states-preview"]);

export function getCategoryRoute(path: string): CategoryRoute | undefined {
  return Object.prototype.hasOwnProperty.call(CATEGORY_ROUTES, path) ? CATEGORY_ROUTES[path] : undefined;
}

export function allCategoryRoutes(): CategoryRoute[] {
  return LIST;
}

/** Category ids for a route: the pillar plus all of its children (WP REST does not include children by itself). */
export function categoryIdsFor(route: CategoryRoute): number[] {
  return [route.id, ...route.children.map((p) => CATEGORY_ROUTES[p].id)];
}

/** Path ("/hindu-mythology/temples") for a post's primary category slug, if it is one of the mapped categories. */
export function routeBySlug(slug: string): CategoryRoute | undefined {
  return LIST.find((c) => c.slug === slug);
}

/**
 * Where post/article links point.
 * true  -> the live WordPress article, e.g. https://beyondzasya.com/heritage/5-historical-places-in-india/
 * false -> the local Next.js page, e.g. /heritage/5-historical-places-in-india
 * Switch to false once this Next.js site is live on beyondzasya.com.
 */
export const LINK_POSTS_TO_LIVE_SITE = false;

/** Splits a beyondzasya.com link into its local path ("/a/b") and query/hash, or null when it's off-site. */
function splitSiteLink(link: string): { path: string; rest: string } | null {
  if (link.startsWith("/")) return { path: link.replace(/\/+$/, "") || "/", rest: "" };
  try {
    const url = new URL(link);
    if (url.origin !== SITE_ORIGIN && url.origin !== "https://www.beyondzasya.com") return null;
    return { path: url.pathname.replace(/\/+$/, "") || "/", rest: `${url.search}${url.hash}` };
  } catch {
    return null;
  }
}

/** Always the local path: "https://beyondzasya.com/a/b/" -> "/a/b". Used for routing, never affected by the switch. */
export function localPath(link: string): string {
  if (!link) return link;
  const parts = splitSiteLink(link);
  return parts ? `${parts.path}${parts.rest}` : link;
}

/** Where a post link should send the reader (see LINK_POSTS_TO_LIVE_SITE). Off-site links are returned unchanged. */
export function toSitePath(link: string): string {
  if (!link) return link;
  const parts = splitSiteLink(link);
  if (!parts) return link;
  // Trailing slash, like the live permalinks (next.config.ts sets trailingSlash), so links don't go through a redirect.
  const path = parts.path === "/" ? "/" : `${parts.path}/`;
  return LINK_POSTS_TO_LIVE_SITE ? `${SITE_ORIGIN}${path}${parts.rest}` : `${path}${parts.rest}`;
}

/**
 * Rewrites beyondzasya.com links inside WP HTML to local paths, except for assets, taxonomy archives and
 * individual web stories (they stay absolute so they keep working).
 */
export function rewriteInternalLinks(html: string): string {
  return html.replace(/href="(https?:\/\/(?:www\.)?beyondzasya\.com)(\/[^"]*)?"/g, (match, _origin: string, path = "/") => {
    const first = path.split("/")[1] ?? "";
    const segments = path.split("/").filter(Boolean);
    // Individual web stories are AMP pages that stay on WordPress; the /web-stories listing is local.
    if (first === "wp-content" || first === "wp-json" || first === "category" || first === "tag" || (first === "web-stories" && segments.length > 1)) {
      return match;
    }
    return `href="${toSitePath(path)}"`;
  });
}
