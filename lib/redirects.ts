/** Permanent (301) redirects from old paths, used by next.config.ts and to keep redirected URLs out of the sitemaps. No outer slashes. */

/**
 * Old short sub-category paths: the live site answers 301 to the full category path (e.g. /temples/ ->
 * /hindu-mythology/temples/). Kept in sync with lib/routes.ts.
 */
const SHORT_CATEGORY_PATHS: Record<string, string> = {
  mythology: "hindu-mythology",
  temples: "hindu-mythology/temples",
  gods: "hindu-mythology/gods",
  stories: "hindu-mythology/stories",
  books: "heritage/books",
  legends: "heritage/legends",
  "sacred-sites": "heritage/sacred-sites",
  festivals: "culture/festivals",
  rituals: "culture/rituals",
  symbols: "culture/symbols",
};

/** WordPress category archives that the live site redirects (301) to this app's category pages. */
const CATEGORY_ARCHIVE_REDIRECTS: Record<string, string> = {
  "category/mythology": "hindu-mythology",
  "category/mythology/stories": "hindu-mythology/stories",
  "category/culture": "culture",
  "category/culture/festivals": "culture/festivals",
  "category/culture/rituals": "culture/rituals",
  "category/heritage/sacred-sites": "heritage/sacred-sites",
  "category/news": "news",
};

/** Articles that moved to another category: other articles and a web story still link to the old paths, which were 404s. */
const MOVED_ARTICLES: Record<string, string> = {
  "mythology/sanakaadi-rishi": "hindu-mythology/sanakaadi-rishi",
  "all/manimahesh-kailash-mountain": "sacred-sites/manimahesh-kailash-mountain",
  "mythology/satayug-se-kaliyug-kyon-badla-insaan-ka-aakar": "stories/satayug-se-kaliyug-kyon-badla-insaan-ka-aakar",
  "mythology/pavitar-van": "stories/pavitar-van",
  "temples/himachal-pradesh-all-hindu-temple": "temples/himachal-pradesh-all-temple",
};

const onEnglishSite = (paths: Record<string, string>) =>
  Object.fromEntries(Object.entries(paths).map(([from, to]) => [`en/${from}`, `en/${to}`]));

export const PATH_REDIRECTS: Readonly<Record<string, string>> = {
  ...SHORT_CATEGORY_PATHS,
  ...CATEGORY_ARCHIVE_REDIRECTS,
  ...MOVED_ARTICLES,
  ...onEnglishSite(MOVED_ARTICLES),
};
