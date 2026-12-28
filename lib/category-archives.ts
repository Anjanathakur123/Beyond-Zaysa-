/**
 * WordPress category archives that have a page in this app (the hub or archive for the same category). Each one is
 * served at its own /category/ URL with that page's content, and keeps the live site's title and self canonical
 * (next.config.ts rewrites the URL to itself so the catch-all route answers it instead of WordPress).
 * Archives without one (e.g. /category/masik-vrat-katha/pradosh/) still come from WordPress.
 * Plain module: next.config.ts imports it too.
 */
export const CATEGORY_ARCHIVE_HUBS: Record<string, string> = {
  "category/mythology/gods": "hindu-mythology/gods",
  "category/mythology/temples": "hindu-mythology/temples",
  "category/heritage": "heritage",
  "category/heritage/books": "heritage/books",
  "category/heritage/legends": "heritage/legends",
  "category/culture/symbols": "culture/symbols",
  "category/weekly-vrat-katha": "weekly-vrat-katha",
  "category/masik-vrat-katha": "masik-vrat-katha",
  "category/amavasya-vrat-katha": "amavasya-vrat-katha",
  "category/special-festivals-vrat-katha": "special-festivals-vrat-katha",
  "category/special-sadhana-vrat-katha": "special-sadhana-vrat-katha",
  "category/navratri-katha": "navratri-vrat-katha",
  "category/ekadashi": "vrat-katha/ekadashi-vrat-katha",
};

/**
 * True for a path under /category/ (the hubs above and their pagination): a WordPress archive URL, served in Hindi
 * only. It has no /en/ twin, so its page carries no hreflang and the language switcher falls back to Google Translate;
 * the same content in English is the hub's own /en/ page (e.g. /en/hindu-mythology/gods/).
 */
export function isCategoryArchivePath(segments: string[]): boolean {
  return segments[0] === "category";
}
