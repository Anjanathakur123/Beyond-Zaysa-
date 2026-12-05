/**
 * Listing pagination at /<path>/page/<n>/, like the live WordPress site. next.config.ts rewrites those URLs to
 * /<path>/?page=<n> internally, and proxy.ts answers 404 for a page past the last one (see lib/known-paths.ts).
 */

/** Items per page for each paginated listing. Shared with proxy.ts, which works out each listing's last page. */
export const PER_PAGE = {
  category: 9,
  news: 10,
  webStories: 10,
} as const;

/** Link to page `n` of a listing whose first page is `basePath` (ending in "/"). */
export function pagedHref(basePath: string, n: number): string {
  return n <= 1 ? basePath : `${basePath}page/${n}/`;
}

/** "/news/page/3/" -> { base: "/news/", page: 3 }; null when the path isn't a paginated URL. */
export function splitPaged(pathname: string): { base: string; page: number } | null {
  const m = pathname.match(/^(.*\/)page\/(\d+)\/?$/);
  return m ? { base: m[1], page: Number(m[2]) } : null;
}
