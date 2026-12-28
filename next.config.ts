import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { CATEGORY_ARCHIVE_HUBS } from "./lib/category-archives";
import { buildIndex, serializeIndex } from "./lib/known-paths.ts";
import { baseSecurityHeaders, contentSecurityPolicy } from "./lib/security-headers.ts";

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

const nextConfig: NextConfig = {
  // Every live-site URL ends in "/" (WordPress permalinks); keep the same URLs so links and rankings carry over.
  trailingSlash: true,
  poweredByHeader: false,
  async headers() {
    const csp = { key: "Content-Security-Policy", value: contentSecurityPolicy(process.env.NODE_ENV !== "production") };
    return [
      { source: "/:path*", headers: baseSecurityHeaders() },
      // The CSP is for this app's pages. Pages proxied from WordPress (web stories, the remaining category archives,
      // uploads; see rewrites below) run WordPress's own scripts and styles, so they are left out. (Next does not add
      // these headers to external rewrites anyway: WordPress / its proxy must send its own.)
      { source: "/:path((?!web-stories/[^/]+/|category/|wp-content/).*)", headers: [csp] },
      // ...except the category archives this app serves itself.
      ...Object.keys(CATEGORY_ARCHIVE_HUBS).flatMap((from) => [
        { source: `/${from}/`, headers: [csp] },
        { source: `/${from}/page/:n(\\d+)/`, headers: [csp] },
      ]),
    ];
  },
  async redirects() {
    return [
      ...Object.entries({ ...SHORT_CATEGORY_PATHS, ...CATEGORY_ARCHIVE_REDIRECTS }).map(([from, to]) => ({
        source: `/${from}/`,
        destination: `/${to}/`,
        // Same status as the live site, so search engines see an unchanged redirect.
        statusCode: 301 as const,
      })),
      // WordPress's "most popular" page (a grid of popular posts) is this app's popular sort on /explore/.
      { source: "/explore/most-popular/", destination: "/explore/?sort=popular", statusCode: 301 as const },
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
      // Category archives with a page in this app, including their pagination: rewritten to the Hindi catch-all route
      // (proxy.ts skips /category/, so it doesn't add the /hi/ segment here), which serves them with the archive's Rank
      // Math head before the WordPress rewrite below can. ?wpArchive= on paginated archives tells the page which archive
      // page this is, so its SEO head is that page's.
      ...Object.keys(CATEGORY_ARCHIVE_HUBS).flatMap((from) => [
        { source: `/${from}/`, destination: `/hi/${from}/` },
        { source: `/${from}/page/:n(\\d+)/`, destination: `/hi/${from}/?page=:n&wpArchive=${from}/page/:n` },
      ]),
      // Served by WordPress at their live URLs: individual web stories (AMP), the remaining category archives and
      // uploaded media (images linked from post HTML). The /web-stories/ listing itself is this app's page.
      { source: "/web-stories/:slug/", destination: `${WP_ORIGIN}/web-stories/:slug/` },
      { source: "/category/:path*/", destination: `${WP_ORIGIN}/category/:path*/` },
      { source: "/wp-content/uploads/:path*", destination: `${WP_ORIGIN}/wp-content/uploads/:path*` },
      // Listing pagination (/<path>/page/<n>/) is rewritten by proxy.ts, with the language (lib/locale-routing.ts).
    ];
  },
  experimental: {
    // Every page sits under the app/[lang] root layout, so there is no layout for a URL that matches no route: this
    // renders app/global-not-found.tsx for those. Known URLs that don't exist get the not-found page of their language.
    globalNotFound: true,
    // A WordPress request can time out while pages are built; retry a failed page twice before failing the build.
    staticGenerationRetryCount: 2,
    // ~180 pages prerender and each reads WordPress, which answers slowly under load: fewer workers and fewer pages
    // per worker keep the build from flooding it (cpus in config-shared.d.ts; staticGeneration* in the docs).
    cpus: 2,
    staticGenerationMaxConcurrency: 3,
  },
  cacheComponents: true,
  // Off because of an upstream bug in Next 16.4.6: after an uncaught render error the runtime-prefetch stream
  // ("p" in app-render.js) stays open, so the HTML response never ends (seen on unknown URLs during a WordPress
  // outage, T-29845). Remove this line when Next fixes it.
  partialPrefetching: false,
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

/**
 * Every page reads WordPress, so a build without WORDPRESS_API_URL can't succeed: stop at once with a clear message
 * instead of a prerender error on the first page. `.env*` files aren't in git, so a fresh clone needs its own.
 */
export default async function config(phase: string): Promise<NextConfig> {
  if (phase === PHASE_PRODUCTION_BUILD && !process.env.WORDPRESS_API_URL) {
    throw new Error(
      "WORDPRESS_API_URL is not set. Copy .env.example to .env (or .env.local) and set it to the wp/v2 REST base, " +
        "e.g. https://beyondzasya.com/wp-json/wp/v2",
    );
  }
  // The index of paths that exist, taken once at build time and inlined into the proxy bundle: during a WordPress
  // outage proxy.ts answers 404 for unknown URLs from it (lib/known-paths.ts). Empty when it can't be built.
  // `next typegen` (postinstall, typecheck) loads this config with the build phase too, but must not crawl WordPress.
  const building =
    phase === PHASE_PRODUCTION_BUILD && (process.argv.includes("build") || process.env.npm_lifecycle_event === "build");
  if (building) {
    process.env.BZ_KNOWN_PATHS_SNAPSHOT ??= await buildIndex()
      .then(serializeIndex)
      .catch((e: unknown) => {
        console.warn("[beyond-zasya] known-paths snapshot not built:", e instanceof Error ? e.message : e);
        return "";
      });
  }
  return {
    ...nextConfig,
    env: {
      BZ_KNOWN_PATHS_SNAPSHOT: building ? process.env.BZ_KNOWN_PATHS_SNAPSHOT : "",
    },
  };
}
