/**
 * The English (/en/) twin of a URL, and links made for the page's language. Plain module with no imports on purpose:
 * client components (the language switcher, the menus) use it, and lib/routes.ts would pull the whole route map into
 * the browser bundle.
 */

export type Lang = "hi" | "en";

/** Every language of the site, Hindi (the original) first. */
export const LANGS: readonly Lang[] = ["hi", "en"];

/** Narrows a route segment to a language; anything else is not a page of this site. */
export function isLang(value: string | undefined): value is Lang {
  return value === "hi" || value === "en";
}

/** First path segment of every English page: /en/<the Hindi path>/. */
export const EN_PREFIX = "en";

/**
 * First segment of the app route a Hindi page is rendered from (app/[lang] with lang "hi"). Never in a public URL:
 * proxy.ts rewrites /<path>/ to /hi/<path>/, so only the server sees it.
 */
export const HI_PREFIX = "hi";

/** True for "/en" and anything under "/en/". */
export function isEnglishPath(pathname: string): boolean {
  return pathname === `/${EN_PREFIX}` || pathname.startsWith(`/${EN_PREFIX}/`);
}

/** "/a/b" or "/a/b/" -> "/en/a/b/" (trailing slash, like every URL of the site). */
export function toEnglishPath(path: string): string {
  const clean = path.replace(/^\/+/, "").replace(/\/+$/, "");
  return clean ? `/${EN_PREFIX}/${clean}/` : `/${EN_PREFIX}/`;
}

/** "/en/a/b/" -> "/a/b/"; a path that isn't English comes back with a trailing slash only. */
export function fromEnglishPath(pathname: string): string {
  const rest = isEnglishPath(pathname) ? pathname.slice(`/${EN_PREFIX}`.length) : pathname;
  const clean = rest.replace(/^\/+/, "").replace(/\/+$/, "");
  return clean ? `/${clean}/` : "/";
}

/**
 * The path without its language segment: "/hi/a/" and "/en/a/" -> "/a/". A Hindi page's pathname is /hi/<path>/ while
 * the server renders it (the proxy rewrite) but /<path>/ in the browser, so anything compared on both sides strips it.
 */
export function stripLangPrefix(pathname: string): string {
  const match = /^\/(?:hi|en)(?=\/|$)/.exec(pathname);
  if (!match) return pathname;
  return pathname.slice(match[0].length) || "/";
}

/**
 * The search results page. It is kept out of the index in both languages, so it declares no hreflang twin, but each
 * language has it: the language switcher goes to /en/search/ (and back) with the query kept.
 */
export function isSearchPath(pathname: string): boolean {
  return /^\/search\/?$/.test(pathname);
}

/**
 * Paths that are the same in both languages: uploads, the feed, WordPress category archives and the individual web
 * stories, not the listing's own /web-stories/page/<n>/ (all served by WordPress or a route handler, never by app/[lang]).
 */
const SHARED_PATH = /^\/(?:wp-content\/|feed(?:\/|$)|category\/|web-stories\/(?!page\/\d)[^/?#]+)/;

/** True for a path that is the same in both languages (SHARED_PATH): never prefixed, never rewritten to app/[lang]. */
export function isSharedPath(path: string): boolean {
  return SHARED_PATH.test(path);
}

/**
 * A link for a page in `lang`: an internal path gets /en/ in front for English and is left alone for Hindi. External
 * URLs, anchors, shared paths (SHARED_PATH) and paths already under /en/ are returned as they are.
 */
export function localHref(href: string, lang: Lang): string {
  if (lang === "hi" || !href.startsWith("/") || href.startsWith("//")) return href;
  if (isSharedPath(href) || isEnglishPath(href.replace(/[?#].*$/, ""))) return href;
  return `/${EN_PREFIX}${href}`;
}
