/**
 * Which paths exist, decided before the page renders so an unknown URL answers a real HTTP 404. With Cache
 * Components the page starts streaming a 200 shell before it can call notFound(), so the check has to happen in
 * proxy.ts (see node_modules/next/dist/docs/01-app/02-guides/streaming.md, "The HTTP contract").
 *
 * Runs in Proxy, so it can't use "use cache": the index lives in module memory and is refreshed every 15 minutes.
 * Mirrors resolve() in app/[...path]/page.tsx: category and vrat archives from lib/routes, plus every post and vrat
 * katha at its WordPress permalink and every WordPress page at /<slug>, plus /author/<slug> for app/author/[slug].
 * Paginated listings (/<path>/page/<n>/) exist up to their last page, worked out from WordPress's counts.
 */
import { PER_PAGE, splitPaged } from "./pagination";
import { NEWS, RESERVED_ROOT, allCategoryRoutes, getCategoryRoute, getVratRoute } from "./routes";

const TTL_MS = 15 * 60 * 1000;
const TIMEOUT_MS = 15000;
/** A path missing from an index older than this triggers one rebuild before it is answered as a 404. */
const RECHECK_MS = 60 * 1000;
/** After a failed build, don't ask WordPress again for this long. */
const FAILURE_BACKOFF_MS = 30 * 1000;

/** Single-segment paths served by their own app route (not the catch-all). */
const STATIC_ROOT = new Set([...RESERVED_ROOT, "search"]);

/** "/a/b/" or "https://beyondzasya.com/a/b/" -> "/a/b", decoded and lower-cased. */
export function pathKey(link: string): string {
  let path = link;
  try {
    path = new URL(link, "https://beyondzasya.com").pathname;
  } catch {
    /* keep as is */
  }
  try {
    path = decodeURIComponent(path);
  } catch {
    /* already decoded */
  }
  return (path.replace(/\/+$/, "") || "/").toLowerCase();
}

/** `pastEnd`: a 400 means "page past the last one" (only valid for page 2 and up), not a failure. */
async function get(url: string, pastEnd = false): Promise<Response> {
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok && !(pastEnd && res.status === 400)) throw new Error(`${new URL(url).pathname} answered ${res.status}`);
  return res;
}

async function fetchAll<T>(base: string, type: string, fields: string): Promise<T[]> {
  const out: T[] = [];
  for (let page = 1; page <= 20; page++) {
    const res = await get(`${base}/${type}?per_page=100&page=${page}&_fields=${fields}`, page > 1);
    if (res.status === 400) break; // past the last page
    const data = (await res.json()) as T[];
    out.push(...data);
    if (page >= (Number(res.headers.get("x-wp-totalpages")) || 1) || data.length === 0) break;
  }
  return out;
}

type Index = {
  /** Catch-all paths backed by a WordPress item. */
  keys: Set<string>;
  /** Last page of each paginated listing, by path key ("/news"). */
  lastPage: Map<string, number>;
};

async function buildIndex(): Promise<Index> {
  const base = process.env.WORDPRESS_API_URL?.replace(/\/+$/, "");
  if (!base) throw new Error("WORDPRESS_API_URL is not set");
  const [posts, vrat, pages, authors, categories, stories] = await Promise.all([
    fetchAll<{ link: string }>(base, "posts", "link"),
    fetchAll<{ link: string }>(base, "vrat-katha", "link"),
    fetchAll<{ slug: string }>(base, "pages", "slug"),
    fetchAll<{ slug: string }>(base, "users", "slug"),
    fetchAll<{ id: number; count: number }>(base, "categories", "id,count"),
    get(`${base.replace(/\/wp\/v2$/, "")}/web-stories/v1/web-story?per_page=1&_fields=id`),
  ]);

  const keys = new Set<string>();
  for (const item of [...posts, ...vrat]) keys.add(pathKey(item.link));
  for (const page of pages) keys.add(`/${page.slug.toLowerCase()}`);
  for (const author of authors) keys.add(`/author/${author.slug.toLowerCase()}`);

  // The same page counts the listings show (CategoryListing, NewsArchive, /web-stories). Pillar hubs and vrat
  // archives have no pagination, so they get no entry and any /page/<n>/ under them is a 404.
  const count = new Map(categories.map((c) => [c.id, c.count]));
  const pagesOf = (total: number, perPage: number) => Math.max(1, Math.ceil(total / perPage));
  const lastPage = new Map<string, number>();
  for (const route of allCategoryRoutes()) {
    if (route.parent !== null) lastPage.set(`/${route.path}`, pagesOf(count.get(route.id) ?? 0, PER_PAGE.category));
  }
  lastPage.set(`/${NEWS.path}`, pagesOf(count.get(NEWS.id) ?? 0, PER_PAGE.news));
  lastPage.set("/web-stories", pagesOf(Number(stories.headers.get("x-wp-total")) || 0, PER_PAGE.webStories));
  return { keys, lastPage };
}

/** `at` is when the build started, so a publish that happened mid-build still marks it stale. */
let index: (Index & { at: number }) | null = null;
let pending: Promise<Index> | null = null;
let staleMarkedAt = 0;
let failedUntil = 0;

/** Called by proxy.ts when WordPress reports a publish: the next unknown path rebuilds the index before it 404s. */
export function markKnownPathsStale(): void {
  staleMarkedAt = Date.now();
}

function refresh(): Promise<Index> {
  if (!pending) {
    const startedAt = Date.now();
    pending = buildIndex()
      .then((built) => {
        index = { ...built, at: startedAt };
        return built;
      })
      .catch((error: unknown) => {
        failedUntil = Date.now() + FAILURE_BACKOFF_MS;
        throw error;
      })
      .finally(() => {
        pending = null;
      });
  }
  return pending;
}

/** Serves a stale index while it refreshes in the background. */
async function wordpressIndex(): Promise<Index> {
  if (!index) return refresh();
  if (Date.now() - index.at > TTL_MS) refresh().catch(() => {});
  return index;
}

async function lookup(check: (idx: Index) => boolean): Promise<boolean | null> {
  // A recent build failed: answer from what we have (a hit is still a hit) without asking WordPress again.
  if (Date.now() < failedUntil) return index && check(index) ? true : null;
  try {
    const idx = await wordpressIndex();
    if (check(idx)) return true;
    // A miss: the item may be newer than the index. Rebuild once (shared by concurrent requests) before saying 404.
    if (index && staleMarkedAt <= index.at && Date.now() - index.at <= RECHECK_MS) return false;
    return check(await refresh());
  } catch (error) {
    console.error("[beyond-zasya] known paths unavailable:", error instanceof Error ? error.message : error);
    return null;
  }
}

/**
 * true when the app serves this path, false when it is a 404, and null when it can't be told here (WordPress
 * unreachable, or a listing whose page count lives elsewhere): the caller then lets the page decide, as before.
 */
export async function pathExists(pathname: string): Promise<boolean | null> {
  const paged = splitPaged(pathname);
  if (paged) {
    const base = pathKey(paged.base);
    if (paged.page < 2) return false; // page 1 lives at the listing's own URL (next.config.ts redirects /page/1/)
    if (base === "/videos") return null; // page count comes from YouTube; VideoBrowser handles it
    return lookup((idx) => paged.page <= (idx.lastPage.get(base) ?? 0));
  }

  const key = pathKey(pathname);
  const parts = key.split("/").filter(Boolean);
  if (parts.length === 0) return true;
  if (parts.length === 1 && STATIC_ROOT.has(parts[0])) return true;
  // Individual web stories are served by WordPress (next.config.ts rewrite), which answers its own 404.
  if (parts[0] === "web-stories") return parts.length === 2;
  if (parts[0] === "author" && parts.length !== 2) return false;
  if (parts.length > 3) return false;
  if (parts.length === 1 && parts[0] === NEWS.path) return true;
  if (getCategoryRoute(parts.join("/")) || (parts.length === 1 && getVratRoute(parts[0]))) return true;
  return lookup((idx) => idx.keys.has(key));
}
