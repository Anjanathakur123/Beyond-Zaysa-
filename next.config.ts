import type { NextConfig } from "next";

/**
 * The WordPress origin (from WORDPRESS_API_URL, the wp/v2 REST base). Pages this app doesn't rebuild are proxied
 * there, so after launch WordPress must stay reachable on its own host (the same host the API is read from).
 */
const WP_ORIGIN = new URL(process.env.WORDPRESS_API_URL || "https://beyondzasya.com/wp-json/wp/v2").origin;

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

/**
 * WordPress category archives that have a page in this app (the hub or archive for the same category). They are
 * served from that page at their /category/ URL, with the archive's own Rank Math head. Archives without one (e.g.
 * /category/masik-vrat-katha/pradosh/) still come from WordPress.
 */
const CATEGORY_ARCHIVE_HUBS: Record<string, string> = {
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

const nextConfig: NextConfig = {
  // Every live-site URL ends in "/" (WordPress permalinks); keep the same URLs so links and rankings carry over.
  trailingSlash: true,
  async redirects() {
    return [
      ...Object.entries({ ...SHORT_CATEGORY_PATHS, ...CATEGORY_ARCHIVE_REDIRECTS }).map(([from, to]) => ({
        source: `/${from}/`,
        destination: `/${to}/`,
        // Same status as the live site, so search engines see an unchanged redirect.
        statusCode: 301 as const,
      })),
      // Page 1 of a listing is the listing itself (lib/pagination.ts).
      { source: "/:path+/page/1/", destination: "/:path+/", statusCode: 301 as const },
      { source: "/sitemap.xml", destination: "/sitemap_index.xml", statusCode: 301 as const },
    ];
  },
  async rewrites() {
    return [
      // Rank Math sitemaps and stylesheet, served by a route handler that proxies WordPress.
      {
        source: "/:file((?:sitemap_index|main-sitemap|[a-z-]+-sitemap\\d*)\\.(?:xml|xsl))",
        destination: "/wp-sitemaps/:file",
      },
      // Category archives with a page in this app, including their pagination.
      ...Object.entries(CATEGORY_ARCHIVE_HUBS).flatMap(([from, to]) => [
        // ?wpArchive= tells the page which WordPress archive this is, so its SEO head (title, canonical, JSON-LD)
        // is the archive's own, as on the live site.
        { source: `/${from}/`, destination: `/${to}/?wpArchive=${from}` },
        { source: `/${from}/page/:n(\\d+)/`, destination: `/${to}/?page=:n&wpArchive=${from}/page/:n` },
      ]),
      // Served by WordPress at their live URLs: individual web stories (AMP), the remaining category archives and
      // uploaded media (images linked from post HTML). The /web-stories/ listing itself is this app's page.
      { source: "/web-stories/:slug/", destination: `${WP_ORIGIN}/web-stories/:slug/` },
      { source: "/category/:path*/", destination: `${WP_ORIGIN}/category/:path*/` },
      { source: "/wp-content/uploads/:path*", destination: `${WP_ORIGIN}/wp-content/uploads/:path*` },
      // Listing pagination at /<path>/page/<n>/ like the live site; the listings read ?page (lib/pagination.ts).
      { source: "/:path+/page/:n(\\d+)/", destination: "/:path+/?page=:n" },
    ];
  },
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "beyondzasya.com",
        pathname: "/wp-content/uploads/**",
      },
      {
        protocol: "https",
        hostname: "i.ytimg.com",
        pathname: "/vi/**",
      },
      {
        protocol: "https",
        hostname: "static.drikp.com",
        pathname: "/**",
      },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
