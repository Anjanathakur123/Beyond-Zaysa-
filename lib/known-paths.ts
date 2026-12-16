/**
 * Which paths exist, decided before the page renders so an unknown URL answers a real HTTP 404. With Cache
 * Components the page starts streaming a 200 shell before it can call notFound(), so the check has to happen in
 * proxy.ts (see node_modules/next/dist/docs/01-app/02-guides/streaming.md, "The HTTP contract").
 *
 * Runs in Proxy, so it can't use "use cache": the index lives in module memory and is refreshed every 15 minutes.
 * Mirrors resolve() in app/[...path]/page.tsx: category and vrat archives from lib/routes, plus every post and vrat
 * katha at its WordPress permalink and every WordPress page at /<slug>, plus /author/<slug> for app/author/[slug].
 * Paginated listings (/<path>/page/<n>/) exist up to their last page, worked out from WordPress's counts.
 *
 * When WordPress can't be read (an outage), the answer comes from the last good index in memory, or else from a
 * snapshot taken at build time (BZ_KNOWN_PATHS_SNAPSHOT, inlined by next.config.ts), so unknown URLs still get a
 * real 404 and prerendered ones still pass. While WordPress is readable the live index always wins. A new instance
 * answers a hit from the disk copy or snapshot at once, but waits (up to 3s) for the first live build before
 * calling a miss a 404, so a post published after the build isn't 404ed. After markStale on an instance that has
 * never loaded, misses stay undecided (null) until a live load succeeds. The disk copy lives under
 * process.cwd()/.next/cache (the project root, or the standalone server's folder).
 */
import { mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PER_PAGE, splitPaged } from "./pagination.ts";
import { NEWS, RESERVED_ROOT, allCategoryRoutes, getCategoryRoute, getVratRoute } from "./routes.ts";

const TTL_MS = 15 * 60 * 1000;
const TIMEOUT_MS = 15000;
/** A path missing from an index older than this triggers one rebuild before it is answered as a 404. */
const RECHECK_MS = 60 * 1000;
/** After a failed build, don't ask WordPress again for this long. */
const FAILURE_BACKOFF_MS = 30 * 1000;
/** A new instance waits this long for its first live build when the fallbacks say a path is missing. */
const COLD_WAIT_MS = 3000;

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

export type Index = {
  /** Catch-all paths backed by a WordPress item. */
  keys: Set<string>;
  /** Last page of each paginated listing, by path key ("/news"). */
  lastPage: Map<string, number>;
};

export async function buildIndex(): Promise<Index> {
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
  for (const page of pages) keys.add(pathKey(`/${page.slug}`));
  for (const author of authors) keys.add(pathKey(`/author/${author.slug}`));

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

const SNAPSHOT_VERSION = 1;

/** The index as JSON, for the build-time snapshot. */
export function serializeIndex(idx: Index): string {
  return JSON.stringify({
    v: SNAPSHOT_VERSION,
    keys: [...idx.keys],
    lastPage: [...idx.lastPage],
  });
}

/** Inverse of serializeIndex; null for anything missing, empty, malformed or of another version. */
export function parseSnapshot(raw: string | undefined): Index | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as {
      v?: unknown;
      keys?: unknown;
      lastPage?: unknown;
    };
    if (data?.v !== SNAPSHOT_VERSION || !Array.isArray(data.keys) || !Array.isArray(data.lastPage)) return null;
    return {
      keys: new Set(data.keys as string[]),
      lastPage: new Map(data.lastPage as [string, number][]),
    };
  } catch {
    return null;
  }
}

/** Where the last live index is kept between restarts; injectable so tests need no disk. */
type Persist = {
  read(): string | undefined;
  /** Never throws. */
  write(raw: string): void;
};

type Deps = {
  load: () => Promise<Index>;
  /** Build-time index, used only while WordPress can't be read. */
  snapshot: Index | null;
  persist?: Persist;
  /** How long a cold instance waits for its first live build before answering a miss from the fallbacks. */
  coldWaitMs?: number;
  now?: () => number;
};

export function createKnownPaths({ load, snapshot, persist, coldWaitMs = COLD_WAIT_MS, now = Date.now }: Deps) {
  /** The last live index saved by an earlier run of this server (newer than the build snapshot), if any. */
  let disk: Index | null = null;
  try {
    disk = parseSnapshot(persist?.read());
  } catch {
    /* unreadable: ignore */
  }
  /** `at` is when the build started, so a publish that happened mid-build still marks it stale. */
  let index: (Index & { at: number }) | null = null;
  let pending: Promise<Index> | null = null;
  let staleMarkedAt = 0;
  let failedUntil = 0;

  /** Called by proxy.ts when WordPress reports a publish: the next unknown path rebuilds the index before it 404s. */
  function markStale(): void {
    staleMarkedAt = now();
  }

  function refresh(): Promise<Index> {
    if (!pending) {
      const startedAt = now();
      pending = load()
        .then((built) => {
          index = { ...built, at: startedAt };
          try {
            persist?.write(serializeIndex(built));
          } catch (error) {
            console.error("[beyond-zasya] known paths not saved:", error instanceof Error ? error.message : error);
          }
          return built;
        })
        .catch((error: unknown) => {
          failedUntil = now() + FAILURE_BACKOFF_MS;
          throw error;
        })
        .finally(() => {
          pending = null;
        });
    }
    return pending;
  }

  /** Refresh without waiting for it; a failure is logged and starts the backoff. */
  function refreshInBackground(): void {
    refresh().catch((error: unknown) => {
      console.error("[beyond-zasya] known paths unavailable:", error instanceof Error ? error.message : error);
    });
  }

  /** Serves a stale index while it refreshes in the background. */
  async function wordpressIndex(): Promise<Index> {
    if (!index) return refresh();
    if (now() - index.at > TTL_MS) refreshInBackground();
    return index;
  }

  /**
   * WordPress can't be read (or isn't read yet): the last good live index, then the copy saved on disk, then the
   * build snapshot. true on a hit, false on a miss, null with none of them, or on a miss after a publish was
   * signalled that these may not include.
   */
  function fromFallbacks(check: (idx: Index) => boolean): boolean | null {
    const sources = [index, disk, snapshot].filter((s): s is Index => s !== null);
    if (sources.length === 0) return null;
    if (sources.some(check)) return true;
    return staleMarkedAt > (index?.at ?? 0) ? null : false;
  }

  async function lookup(check: (idx: Index) => boolean): Promise<boolean | null> {
    // A recent build failed: don't ask WordPress again yet.
    if (now() < failedUntil) return fromFallbacks(check);
    // Cold instance with something to go on: a hit answers at once. A miss may be newer than the build, so wait a
    // little for the first live build; the build keeps running in the background if it takes longer.
    if (!index && (disk || snapshot)) {
      if (fromFallbacks(check) === true) {
        refreshInBackground();
        return true;
      }
      let timer: ReturnType<typeof setTimeout> | undefined;
      const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("first build still running")), coldWaitMs);
      });
      const first = refresh();
      first.catch((error: unknown) => {
        console.error("[beyond-zasya] known paths unavailable:", error instanceof Error ? error.message : error);
      });
      try {
        return check(await Promise.race([first, timeout]));
      } catch {
        return fromFallbacks(check);
      } finally {
        clearTimeout(timer);
      }
    }
    try {
      const idx = await wordpressIndex();
      if (check(idx)) return true;
      // A miss: the item may be newer than the index. Rebuild once (shared by concurrent requests) before saying 404.
      if (index && staleMarkedAt <= index.at && now() - index.at <= RECHECK_MS) return false;
      return check(await refresh());
    } catch (error) {
      console.error("[beyond-zasya] known paths unavailable:", error instanceof Error ? error.message : error);
      return fromFallbacks(check);
    }
  }

  /**
   * true when the app serves this path, false when it is a 404, and null when it can't be told here (a listing whose
   * page count lives elsewhere, or WordPress unreachable with no snapshot either): the caller then lets the page
   * decide, as before.
   */
  async function pathExists(pathname: string): Promise<boolean | null> {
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

  return { pathExists, markStale };
}

const CACHE_FILE = join(process.cwd(), ".next", "cache", "known-paths.json");

/** Reads and writes the last live index under .next/cache; a copy from before the current build is ignored. */
let diskWriteFailed = false;
const diskCopy: Persist = {
  read() {
    try {
      const builtAt = statSync(join(process.cwd(), ".next", "BUILD_ID")).mtimeMs;
      if (statSync(CACHE_FILE).mtimeMs <= builtAt) return undefined;
      return readFileSync(CACHE_FILE, "utf8");
    } catch {
      return undefined;
    }
  },
  write(raw) {
    if (diskWriteFailed) return; // e.g. a read-only host: say so once, not on every build
    try {
      const tmp = `${CACHE_FILE}.${process.pid}.tmp`;
      mkdirSync(join(process.cwd(), ".next", "cache"), { recursive: true });
      writeFileSync(tmp, raw);
      renameSync(tmp, CACHE_FILE);
    } catch (error) {
      diskWriteFailed = true;
      console.error("[beyond-zasya] known paths not saved:", error instanceof Error ? error.message : error);
    }
  },
};

const known = createKnownPaths({
  load: buildIndex,
  snapshot: parseSnapshot(process.env.BZ_KNOWN_PATHS_SNAPSHOT),
  persist: diskCopy,
});

export const pathExists = known.pathExists;
export const markKnownPathsStale = known.markStale;
