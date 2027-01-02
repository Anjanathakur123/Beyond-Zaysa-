import { LINKS } from "../app/_components/links.ts";
import { toEnglishPath } from "./english-path.ts";
import { mapLimit } from "./map-limit.ts";
import { SITE_ORIGIN, allCategoryRoutes, allVratRoutes } from "./routes.ts";

/** One <sitemap> entry of the sitemap index. */
const INDEX_ENTRY = /<sitemap>[\s\S]*?<\/sitemap>/g;
/** The <loc> of an item sitemap ("…/post-sitemap.xml", "…/vrat-katha-sitemap2.xml"): $1 before the name, $2 the name, $3 after it. */
const ITEM_SITEMAP_LOC = /(<loc>[^<]*\/)((?:post|page|vrat-katha)-sitemap\d*)\.xml(<\/loc>)/;
/** One <url> entry of a sitemap. */
const URL_ENTRY = /<url>[\s\S]*?<\/url>/g;
/** The page's own <loc>; an <image:loc> is a different tag and is left alone. */
const PAGE_LOC = /<loc>\s*([^<\s]+)\s*<\/loc>/;

/**
 * The English twin of a Rank Math sitemap of items, served by app/wp-sitemaps/[file]: "en-post-sitemap2.xml" lists the
 * items of "post-sitemap2.xml" that have English ($1 is that Rank Math file). Null for any other name.
 */
export const EN_ITEM_SITEMAP_FILE = /^en-((?:post|page|vrat-katha)-sitemap\d*\.xml)$/;

/** The sitemap of the English pages this app makes itself (home, archives, explore, ...). */
export const EN_SITE_SITEMAP_FILE = "en-site-sitemap.xml";

/** How many items are looked up at a time while an English sitemap is built. */
const LOOKUPS_AT_ONCE = 8;

/**
 * The sitemap index with the English site sitemap last and, when `withItems`, an English twin right after each item
 * sitemap (same <lastmod>).
 */
export function addEnglishSitemaps(indexXml: string, withItems: boolean): string {
  const twins = indexXml.replace(INDEX_ENTRY, (entry) =>
    withItems && ITEM_SITEMAP_LOC.test(entry) ? `${entry}\n${entry.replace(ITEM_SITEMAP_LOC, "$1en-$2.xml$3")}` : entry,
  );
  const site = `<sitemap>\n<loc>${SITE_ORIGIN}/${EN_SITE_SITEMAP_FILE}</loc>\n</sitemap>\n`;
  return twins.replace("</sitemapindex>", `${site}</sitemapindex>`);
}

/** A sitemap without the URLs on this site whose path (no outer slashes) is in `redirects`: a sitemap lists only final URLs. */
export function dropRedirected(sitemapXml: string, redirects: Readonly<Record<string, string>>): string {
  return sitemapXml.replace(URL_ENTRY, (entry) => {
    const loc = PAGE_LOC.exec(entry)?.[1];
    if (!loc?.startsWith(`${SITE_ORIGIN}/`)) return entry;
    return Object.hasOwn(redirects, loc.slice(SITE_ORIGIN.length).replace(/^\/+|\/+$/g, "")) ? "" : entry;
  });
}

/** The page <loc> of every <url> in a sitemap that is on this site (other origins have no /en/ twin). */
export function sitemapLocs(sitemapXml: string): string[] {
  return (sitemapXml.match(URL_ENTRY) ?? []).flatMap((entry) => {
    const loc = PAGE_LOC.exec(entry)?.[1];
    return loc?.startsWith(`${SITE_ORIGIN}/`) ? [loc] : [];
  });
}

/**
 * Asks `hasEnglish` about each loc (a few at a time) and returns the ones that have English. `null` from it means "could
 * not tell" (the store failed): that loc is left out and counted in `unknown`, so the caller doesn't keep the result long.
 */
export async function englishLocs(
  locs: readonly string[],
  hasEnglish: (loc: string) => Promise<boolean | null>,
): Promise<{ withEnglish: Set<string>; unknown: number }> {
  const withEnglish = new Set<string>();
  let unknown = 0;
  await mapLimit(locs, LOOKUPS_AT_ONCE, async (loc) => {
    const answer = await hasEnglish(loc);
    if (answer === null) unknown += 1;
    else if (answer) withEnglish.add(loc);
  });
  return { withEnglish, unknown };
}

/** A Rank Math sitemap cut down to the entries in `withEnglish`, each <loc> moved to its /en/ URL. Images and dates stay as they are. */
export function toEnglishSitemap(sitemapXml: string, withEnglish: ReadonlySet<string>): string {
  return sitemapXml.replace(URL_ENTRY, (entry) => {
    const loc = PAGE_LOC.exec(entry)?.[1];
    if (!loc || !withEnglish.has(loc)) return "";
    return entry.replace(PAGE_LOC, `<loc>${SITE_ORIGIN}${toEnglishPath(loc.slice(SITE_ORIGIN.length))}</loc>`);
  });
}

/** Paths of the pages this app makes itself that exist in English whole: no search (kept out of the index). */
function englishSitePaths(): string[] {
  const { home, explore, stories, news, videos, vratKatha, about, contact, privacyPolicy } = LINKS;
  return [
    home,
    explore,
    stories,
    news,
    videos,
    vratKatha,
    about,
    contact,
    privacyPolicy,
    ...allCategoryRoutes().map((c) => `/${c.path}/`),
    ...allVratRoutes().map((v) => `/${v.path}/`),
  ];
}

/** The English site sitemap: every page of englishSitePaths() at its /en/ URL. */
export function englishSiteSitemap(): string {
  const urls = englishSitePaths().map((path) => `<url><loc>${SITE_ORIGIN}${toEnglishPath(path)}</loc></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}
