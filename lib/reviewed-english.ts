/**
 * English articles, vrat kathas and pages a person has read and approved for search engines, by Hindi path, e.g.
 * "/temples/jakhu-mandir-shimla/". The stored English is machine translated and often wrong, so an item that isn't
 * listed stays readable at /en/ but is noindex, has no hreflang and is left out of the English sitemaps.
 */
const REVIEWED_ENGLISH_PATHS: readonly string[] = [];

/** The path of a path or link, decoded, without its outer slashes. */
function pathKey(pathOrLink: string): string {
  const { pathname } = new URL(pathOrLink, "https://beyondzasya.com");
  return decodeURI(pathname).replace(/^\/+|\/+$/g, "");
}

/** True when the English version of the item at this Hindi path (or link) may be indexed. */
export function isReviewedEnglish(pathOrLink: string, reviewed: readonly string[] = REVIEWED_ENGLISH_PATHS): boolean {
  const key = pathKey(pathOrLink);
  return reviewed.some((path) => pathKey(path) === key);
}

/** False while nothing is approved: the English item sitemaps would be empty, so the index leaves them out. */
export const HAS_REVIEWED_ENGLISH = REVIEWED_ENGLISH_PATHS.length > 0;
