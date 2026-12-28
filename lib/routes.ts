/**
 * Category route map. Paths mirror the live WordPress permalinks so the same URLs work here.
 * `/heritage/<x>` can be a sub-category OR a post, so callers check this map first.
 */

import { localHref, type Lang } from "./english-path.ts";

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
 * custom post type filtered by `categories=<id>`. Their words (title, heading, intro) are in lib/vrat-copy.ts. (Ekadashi,
 * category 243, is a single vrat katha page on the live site at /vrat-katha/ekadashi-vrat-katha, not an archive.)
 */
export type VratRoute = {
  path: string;
  id: number;
  /** Live hero background (same illustration as /vrat-katha). */
  hero: string;
};

const VRAT_HERO = `${HEROES}/vrat-katha.webp`;

const VRAT_LIST: VratRoute[] = [
  { path: "weekly-vrat-katha", id: 225, hero: VRAT_HERO },
  { path: "masik-vrat-katha", id: 242, hero: VRAT_HERO },
  { path: "amavasya-vrat-katha", id: 248, hero: VRAT_HERO },
  { path: "special-festivals-vrat-katha", id: 227, hero: VRAT_HERO },
  { path: "navratri-vrat-katha", id: 244, hero: VRAT_HERO },
  { path: "special-sadhana-vrat-katha", id: 249, hero: VRAT_HERO },
];

export const VRAT_ROUTES: Record<string, VratRoute> = Object.fromEntries(VRAT_LIST.map((v) => [v.path, v]));

export function getVratRoute(path: string): VratRoute | undefined {
  return Object.prototype.hasOwnProperty.call(VRAT_ROUTES, path) ? VRAT_ROUTES[path] : undefined;
}

export function allVratRoutes(): VratRoute[] {
  return VRAT_LIST;
}

/**
 * The catch-all segment proxy.ts rewrites a known-unknown URL to (/<lang>/__404/, with status 404): resolvePath() gives
 * null for it without asking WordPress, so the page calls notFound() and the not-found page of that language renders.
 */
export const NOT_FOUND_SEGMENT = "__404";

/** Single-segment paths that are (or will be) static routes, or the 404 segment, and must never resolve through the catch-all. */
export const RESERVED_ROOT = new Set(["explore", "vrat-katha", "videos", "about", "contact", "privacy-policy", "web-stories", "author", "feed", "states-preview", NOT_FOUND_SEGMENT]);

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

/** Where a post link should send a reader of `lang`: the page's own twin on the English site (/en/…), else as toSitePath(). */
export function siteHref(link: string, lang: Lang): string {
  return localHref(toSitePath(link), lang);
}

/**
 * Rewrites beyondzasya.com links inside WP HTML to local paths, except for assets, taxonomy archives and
 * individual web stories (they stay absolute so they keep working). On an English page (`lang` "en") every local path,
 * relative ones included, is made a link of the English site (localHref): /en/ in front, except for the paths both
 * languages share (uploads, feed, /category/, web stories). External links are never touched.
 */
export function rewriteInternalLinks(html: string, lang: Lang = "hi"): string {
  const absolute = html.replace(/href="(https?:\/\/(?:www\.)?beyondzasya\.com)(\/[^"]*)?"/g, (match, _origin: string, path = "/") => {
    const first = path.split("/")[1] ?? "";
    const segments = path.split("/").filter(Boolean);
    // Individual web stories are AMP pages that stay on WordPress; the /web-stories listing is local.
    if (first === "wp-content" || first === "wp-json" || first === "category" || first === "tag" || (first === "web-stories" && segments.length > 1)) {
      return match;
    }
    return `href="${localHref(toSitePath(path), lang)}"`;
  });
  if (lang === "hi") return absolute;
  return absolute.replace(/href="(\/(?!\/)[^"]*)"/g, (_match, path: string) => `href="${localHref(path, lang)}"`);
}
