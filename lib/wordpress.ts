import { cacheLife, cacheTag } from "next/cache";
import { cleanListenLead } from "./excerpt";
import { decodeEntities, stripTags } from "./html-text";
import { mapLimit } from "./map-limit";
import { TAGS, itemTag } from "./revalidate";
import type { ItemType } from "./revalidate";

export { decodeEntities, stripTags };

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type PostImage = {
  src: string;
  width: number;
  height: number;
  alt: string;
};

export type Post = {
  id: number;
  title: string;
  excerpt: string;
  /** Absolute https://beyondzasya.com/... URL; use as href. */
  link: string;
  /** Raw WP date string (site-local, no tz). */
  date: string;
  category: { name: string; slug: string } | null;
  image: PostImage | null;
};

/** A single post / vrat katha / page with its body. */
export type FullPost = Post & {
  slug: string;
  /** WordPress parent id (0 when none). Ekadashi kathas have the "एकादशी व्रत कथा" page as parent. */
  parent: number;
  /** Raw `content.rendered` HTML. */
  content: string;
  /** Raw WP last-modified date (site-local, no tz). */
  modified: string;
  /** Full-size featured image URL (hero background), if any. */
  hero: string | null;
  /** Byline author (embedded with the post); null for the site account or when WordPress doesn't send one. */
  author: { name: string; slug: string } | null;
};

export type PostsPage = { posts: Post[]; totalPages: number; total: number };

export type WebStory = {
  id: number;
  title: string;
  link: string;
  poster: { url: string; width: number; height: number } | null;
};

/** Category ids (verified against the live site). */
export const CATEGORY_IDS = {
  news: 230,
  mythology: [6, 12, 10, 9],
  heritage: [7, 15, 11, 16],
  culture: [8, 13, 17, 14],
} as const;

/**
 * Cache lifetimes. Everything expires after 30 days so an already-built page is still served (stale) while
 * WordPress is down; `revalidate` is how soon a visit triggers a refresh. Saves in WordPress expire the tags
 * sooner (app/api/revalidate).
 *
 * Readers use "use cache: remote", here and in the other lib files: on serverless hosting plain "use cache" lives in
 * one instance's memory, so a list rendered at request time (one that reads searchParams) would ask WordPress again on
 * every visit, and a warm instance could miss a tag another one expired. The host provides the shared store; without
 * one (`next start`) it is the same in-memory cache as "use cache".
 */
export const THIRTY_DAYS = 2592000;
const LIST_LIFE = { stale: 300, revalidate: 900, expire: THIRTY_DAYS };
const ITEM_LIFE = { stale: 60, revalidate: 3600, expire: THIRTY_DAYS };
const USER_LIFE = { stale: 3600, revalidate: 86400, expire: THIRTY_DAYS };

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function apiBase(): string {
  const url = process.env.WORDPRESS_API_URL;
  if (!url) {
    throw new Error("WORDPRESS_API_URL is not set (expected the wp/v2 REST base URL).");
  }
  return url.replace(/\/+$/, "");
}

/** WordPress origin, e.g. https://beyondzasya.com (where WP serves sitemaps, feeds and Rank Math). */
export function wpOrigin(): string {
  return new URL(apiBase()).origin;
}

/** wp-json root, e.g. https://beyondzasya.com/wp-json (the base minus the trailing /wp/v2). */
export function wpJsonRoot(): string {
  return apiBase().replace(/\/wp\/v2$/, "");
}

/** Plain-text excerpt without WordPress's trailing "[…]" / "[...]" more-marker. */
export function cleanExcerpt(html: string, title = ""): string {
  const plain = stripTags(html);
  const text = plain.replace(/\s*\[\s*(?:…|\.\.\.)\s*\]\s*$/u, "").trim();
  const lead = cleanListenLead(text, title);
  return text && text !== plain ? `${lead}…` : lead;
}

/**
 * fetch with up to two retries (500ms, 1.5s apart) for transient failures only: a network error, a timeout, 429 or
 * 5xx. Other statuses return at once for the caller to judge. The last failure is thrown, never swallowed, so an
 * outage still reaches error.tsx instead of turning into a 404. The build gets a longer timeout because ~180 pages
 * ask a slow WordPress at once.
 */
async function fetchWp(url: string): Promise<Response> {
  const timeout = process.env.NEXT_PHASE === "phase-production-build" ? 30000 : 15000;
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(timeout) });
      if ((res.status === 429 || res.status >= 500) && attempt < 2) {
        await res.body?.cancel();
      } else {
        return res;
      }
    } catch (error) {
      if (attempt >= 2) throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, attempt === 0 ? 500 : 1500));
  }
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetchWp(url);
  if (!res.ok) throw new Error(`Request failed (${res.status}) for ${new URL(url).pathname}`);
  return (await res.json()) as T;
}

async function fetchJsonWithPages<T>(url: string): Promise<{ data: T; totalPages: number; total: number }> {
  const res = await fetchWp(url);
  // WP answers 400 (rest_post_invalid_page_number) for pages past the end; treat only that as an empty page.
  if (res.status === 400) {
    const body = (await res.json().catch(() => null)) as { code?: string } | null;
    if (body?.code === "rest_post_invalid_page_number") return { data: [] as unknown as T, totalPages: 0, total: 0 };
  }
  if (!res.ok) throw new Error(`Request failed (${res.status}) for ${new URL(url).pathname}`);
  return { data: (await res.json()) as T, totalPages: Number(res.headers.get("x-wp-totalpages") ?? "1") || 1,
    total: Number(res.headers.get("x-wp-total") ?? "0") || 0,
  };
}

/** Only what normalizePost reads. Drops `content` (the full katha text), which pushes big categories past
 *  Next's 2MB data-cache limit and makes the fetch come back empty. `_links` is needed for `_embed` to work. */
const LIST_FIELDS = "_fields=id,title,excerpt,link,date,_links,_embedded";

/** Every list of posts asks for just this: whole posts are ten times the size, and time out first when WordPress is slow. */
const POST_LIST = `_embed=wp:featuredmedia,wp:term&${LIST_FIELDS}`;

/* eslint-disable @typescript-eslint/no-explicit-any */
function pickImage(raw: any): PostImage | null {
  const media = raw?._embedded?.["wp:featuredmedia"]?.[0];
  if (!media || media.code || !media.source_url) return null;
  const sizes = media.media_details?.sizes ?? {};
  const size = sizes.medium_large ?? sizes.large ?? sizes.full;
  const src: string | undefined = size?.source_url ?? media.source_url;
  if (!src) return null;
  return {
    src,
    width: size?.width ?? media.media_details?.width ?? 1200,
    height: size?.height ?? media.media_details?.height ?? 675,
    alt: typeof media.alt_text === "string" ? media.alt_text : "",
  };
}

function normalizePost(raw: any): Post {
  const cat = raw?._embedded?.["wp:term"]?.[0]?.[0];
  // Some WordPress titles end with the site name ("… | Beyond Zasya"); cards never show it.
  const title = decodeEntities(String(raw.title?.rendered ?? "")).trim().replace(/\s*\|\s*Beyond\s*Zasya\s*$/i, "");
  return {
    id: raw.id,
    title,
    excerpt: cleanExcerpt(String(raw.excerpt?.rendered ?? ""), title),
    link: raw.link,
    date: raw.date,
    category: cat ? { name: decodeEntities(String(cat.name)), slug: String(cat.slug) } : null,
    image: pickImage(raw),
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/* ------------------------------------------------------------------ */
/* Posts                                                               */
/* ------------------------------------------------------------------ */

/** Latest posts from the given category ids (parent + children for a pillar). */
export async function getPosts(categoryIds: number[], perPage: number): Promise<Post[]> {
  "use cache: remote";
  cacheLife(LIST_LIFE);
  cacheTag("wordpress-posts");
  const url = `${apiBase()}/posts?${POST_LIST}&per_page=${perPage}&categories=${categoryIds.join(",")}`;
  const data = await fetchJson<unknown[]>(url);
  return data.map(normalizePost);
}

/** One page of posts from the given category ids (parent + children), plus the total page count. */
export async function getPostsPage(categoryIds: number[], page: number, perPage: number): Promise<PostsPage> {
  "use cache: remote";
  cacheLife(LIST_LIFE);
  cacheTag("wordpress-posts");
  const url = `${apiBase()}/posts?${POST_LIST}&per_page=${perPage}&page=${page}&categories=${categoryIds.join(",")}`;
  const { data, totalPages, total } = await fetchJsonWithPages<unknown[]>(url);
  return { posts: data.map(normalizePost), totalPages, total };
}

/**
 * Published post count per category id, from one lightweight categories request (WordPress keeps `count` up to
 * date). Used for the "N लेख" badges instead of one posts query per category, which could time out and read as 0.
 */
export async function getCategoryCounts(): Promise<Record<number, number>> {
  "use cache: remote";
  cacheLife(LIST_LIFE);
  cacheTag("wordpress-posts");
  const data = await fetchJson<{ id: number; count: number }[]>(`${apiBase()}/categories?per_page=100&_fields=id,count`);
  return Object.fromEntries(data.map((c) => [c.id, c.count]));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function pickAuthor(raw: any): FullPost["author"] {
  const a = raw?._embedded?.author?.[0];
  if (!a || a.code || !a.slug || a.slug === "admin" || !String(a.name ?? "").trim()) return null;
  return { name: decodeEntities(String(a.name)).trim(), slug: String(a.slug) };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeFull(raw: any): FullPost {
  const media = raw?._embedded?.["wp:featuredmedia"]?.[0];
  return {
    ...normalizePost(raw),
    slug: String(raw.slug ?? ""),
    parent: Number(raw.parent ?? 0) || 0,
    content: String(raw.content?.rendered ?? ""),
    modified: String(raw.modified ?? raw.date ?? ""),
    hero: media && !media.code && media.source_url ? String(media.source_url) : null,
    author: pickAuthor(raw),
  };
}

/**
 * One post / vrat katha / page by slug, straight from WordPress (not cached), or null when it has none. The cached
 * readers below wrap it; the English job (lib/english-job.ts) calls it directly, because it needs the text as it is now.
 */
export async function fetchItemBySlug(type: ItemType, slug: string): Promise<FullPost | null> {
  const data = await fetchJson<unknown[]>(`${apiBase()}/${type}?_embed=wp:featuredmedia,wp:term,author&slug=${encodeURIComponent(slug)}`);
  // A non-array answer is WordPress failing, not "no such item": throw so it never reads as a 404.
  if (!Array.isArray(data)) throw new Error(`Unexpected answer for ${type} slug lookup`);
  return data.length > 0 ? normalizeFull(data[0]) : null;
}

/** "https://beyondzasya.com/a/b/" -> "/a/b", decoded and lower-cased, for comparing permalinks. */
function permalinkKey(link: string): string {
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

/** Every item of a REST type (per_page=100): page 1 gives X-WP-TotalPages, the rest load in parallel (max 20 pages). */
async function fetchAllPages<T>(type: string, fields: string): Promise<T[]> {
  const url = (page: number) => `${apiBase()}/${type}?per_page=100&page=${page}&_fields=${fields}`;
  const first = await fetchJsonWithPages<T[]>(url(1));
  const rest = await Promise.all(
    Array.from({ length: Math.min(first.totalPages, 20) - 1 }, async (_, i) => (await fetchJsonWithPages<T[]>(url(i + 2))).data),
  );
  return [first.data, ...rest].flat();
}

/**
 * Every published post, vrat katha and page with its body, for the English seed (/api/english). Not cached: the bodies
 * are too big for the data cache, and the caller wants WordPress as it is now. Throws when any type can't be read.
 */
export async function listItems(): Promise<{ type: ItemType; item: FullPost }[]> {
  const types: ItemType[] = ["posts", "vrat-katha", "pages"];
  // A list page with bodies takes WordPress over a minute to render, so list the slugs and fetch each body alone.
  const slugs = await Promise.all(types.map((type) => fetchAllPages<{ slug: string }>(type, "slug")));
  const wanted = slugs.flatMap((list, i) => list.map(({ slug }) => ({ type: types[i], slug })));
  const items: { type: ItemType; item: FullPost }[] = new Array(wanted.length);
  await mapLimit(wanted, LIST_BODY_CONCURRENCY, async ({ type, slug }, index) => {
    items[index] = { type, item: await fetchBody(type, slug) };
  });
  return items;
}

const LIST_BODY_CONCURRENCY = 2;

/** One item's body by slug, without the embeds a page view needs. Throws when WordPress no longer has it. */
async function fetchBody(type: ItemType, slug: string): Promise<FullPost> {
  const fields = "id,slug,link,date,modified,parent,title,excerpt,content";
  const data = await fetchJson<unknown[]>(`${apiBase()}/${type}?slug=${encodeURIComponent(slug)}&_fields=${fields}`);
  if (!Array.isArray(data) || data.length === 0) throw new Error(`No ${type} with slug ${slug}`);
  return normalizeFull(data[0]);
}

/**
 * Permalink -> slug for every post and vrat katha. Some items have a custom permalink in WordPress that is not
 * their slug (e.g. slug "satayug-se-kaliyug", URL /stories/satayug-se-kaliyug-kyon-badla-insaan-ka-aakar), so
 * the URL's last segment can't always be looked up as a slug. Only slug + link are fetched, so this stays small.
 */
async function getPermalinkIndex(): Promise<Record<string, { type: "posts" | "vrat-katha"; slug: string }>> {
  "use cache: remote";
  cacheLife(LIST_LIFE);
  cacheTag(TAGS.permalinks);
  const index: Record<string, { type: "posts" | "vrat-katha"; slug: string }> = {};
  for (const type of ["posts", "vrat-katha"] as const) {
    for (const item of await fetchAllPages<{ slug: string; link: string }>(type, "slug,link")) {
      index[permalinkKey(item.link)] = { type, slug: item.slug };
    }
  }
  return index;
}

/**
 * The post or vrat katha whose WordPress permalink is `path` (e.g. "/gods/maa-baglamukhi-is-the-8th-mahavidya-goddess"),
 * for URLs whose last segment is not the item's slug. Null when no item has that permalink.
 */
export async function getByPermalink(path: string): Promise<{ type: "posts" | "vrat-katha"; post: FullPost } | null> {
  const hit = (await getPermalinkIndex())[permalinkKey(path)];
  if (!hit) return null;
  const post = hit.type === "posts" ? await getPostBySlug(hit.slug) : await getVratBySlug(hit.slug);
  return post ? { type: hit.type, post } : null;
}

/** Single post by slug, or null when WordPress has none. */
export async function getPostBySlug(slug: string): Promise<FullPost | null> {
  "use cache: remote";
  cacheLife(ITEM_LIFE);
  cacheTag(itemTag("posts", slug));
  return fetchItemBySlug("posts", slug);
}

/** Single `vrat-katha` item by slug, or null. */
export async function getVratBySlug(slug: string): Promise<FullPost | null> {
  "use cache: remote";
  cacheLife(ITEM_LIFE);
  cacheTag(itemTag("vrat-katha", slug));
  return fetchItemBySlug("vrat-katha", slug);
}

/** WordPress page by slug, or null. */
export async function getPageBySlug(slug: string): Promise<FullPost | null> {
  "use cache: remote";
  cacheLife(ITEM_LIFE);
  cacheTag("wordpress-pages", itemTag("pages", slug));
  return fetchItemBySlug("pages", slug);
}

/**
 * Permalink and type of every post, vrat katha and page, for generateStaticParams. One type failing doesn't hide
 * the others; throws when all three fail. Plain "use cache": only the build reads it.
 */
export async function getAllLinks(): Promise<{ type: "posts" | "vrat-katha" | "pages"; link: string }[]> {
  "use cache";
  cacheLife(LIST_LIFE);
  cacheTag(TAGS.permalinks);
  const types = ["posts", "vrat-katha", "pages"] as const;
  const results = await Promise.allSettled(types.map((type) => fetchAllPages<{ link: string }>(type, "link")));
  if (results.every((r) => r.status === "rejected")) throw new Error("WordPress links unavailable");
  const links: { type: (typeof types)[number]; link: string }[] = [];
  for (const [i, result] of results.entries()) {
    if (result.status === "fulfilled") links.push(...result.value.map((item) => ({ type: types[i], link: item.link })));
    else console.error(`[beyond-zasya] ${types[i]} links unavailable:`, result.reason instanceof Error ? result.reason.message : result.reason);
  }
  return links;
}

/** Latest posts from any category. */
export async function getLatestPosts(perPage: number): Promise<Post[]> {
  "use cache: remote";
  cacheLife(LIST_LIFE);
  cacheTag("wordpress-posts");
  const data = await fetchJson<unknown[]>(`${apiBase()}/posts?${POST_LIST}&per_page=${perPage}`);
  return data.map(normalizePost);
}

/** Posts by slug, in the order given. Missing slugs are skipped. */
export async function getPostsBySlugs(slugs: string[]): Promise<Post[]> {
  "use cache: remote";
  cacheLife(LIST_LIFE);
  cacheTag("wordpress-posts");
  const url = `${apiBase()}/posts?${POST_LIST},slug&per_page=${slugs.length}&slug=${slugs.map(encodeURIComponent).join(",")}`;
  const data = await fetchJson<unknown[]>(url);
  const posts = data.map((raw) => ({ slug: String((raw as { slug?: string }).slug ?? ""), post: normalizePost(raw) }));
  return slugs.flatMap((slug) => posts.filter((p) => p.slug === slug).map((p) => p.post));
}

/** One page of `vrat-katha` items in a vrat category, plus the total page count. */
export async function getVratPage(categoryId: number, page: number, perPage: number): Promise<PostsPage> {
  "use cache: remote";
  cacheLife(LIST_LIFE);
  cacheTag("wordpress-vrat-katha");
  const url = `${apiBase()}/vrat-katha?_embed=wp:featuredmedia&per_page=${perPage}&page=${page}&categories=${categoryId}&${LIST_FIELDS}`;
  const { data, totalPages, total } = await fetchJsonWithPages<unknown[]>(url);
  return { posts: data.map(normalizePost), totalPages, total };
}

/**
 * Child kathas of a vrat katha (WordPress `parent`), e.g. the 24 Ekadashis under /vrat-katha/ekadashi-vrat-katha.
 * Empty for a katha without children.
 */
export async function getVratChildren(parentId: number): Promise<(Post & { slug: string })[]> {
  "use cache: remote";
  cacheLife(LIST_LIFE);
  cacheTag("wordpress-vrat-katha");
  const data = await fetchJson<{ slug?: string }[]>(
    `${apiBase()}/vrat-katha?_embed=wp:featuredmedia&parent=${parentId}&per_page=100&${LIST_FIELDS},slug`,
  );
  return data.map((raw) => ({ ...normalizePost(raw), slug: String(raw.slug ?? "") }));
}

/** `vrat-katha` items by id (for posts that have no category). */
export async function getVratByIds(ids: number[]): Promise<Post[]> {
  "use cache: remote";
  cacheLife(LIST_LIFE);
  cacheTag("wordpress-vrat-katha");
  if (ids.length === 0) return [];
  const data = await fetchJson<unknown[]>(`${apiBase()}/vrat-katha?_embed=wp:featuredmedia&include=${ids.join(",")}&per_page=${ids.length}&${LIST_FIELDS}`);
  return data.map(normalizePost);
}

/** Every published vrat katha (all categories, plus uncategorized ones), title/link/excerpt only — the search index. */
export async function getAllVratForSearch(): Promise<Post[]> {
  "use cache: remote";
  cacheLife(LIST_LIFE);
  cacheTag("wordpress-vrat-katha");
  const fields = "_fields=id,title,excerpt,link,date";
  const first = await fetchJsonWithPages<unknown[]>(`${apiBase()}/vrat-katha?per_page=100&page=1&${fields}`);
  const rest = await Promise.all(
    Array.from({ length: Math.min(first.totalPages, 10) - 1 }, (_, i) =>
      fetchJson<unknown[]>(`${apiBase()}/vrat-katha?per_page=100&page=${i + 2}&${fields}`),
    ),
  );
  return [first.data, ...rest].flat().map(normalizePost);
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function normalizeStory(s: any): WebStory {
  return {
    id: s.id,
    link: s.link,
    title: decodeEntities(String(typeof s.title === "string" ? s.title : (s.title?.rendered ?? ""))).trim(),
    poster: s.story_poster?.url
      ? { url: s.story_poster.url, width: s.story_poster.width ?? 640, height: s.story_poster.height ?? 853 }
      : null,
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/** One page of web stories plus the total page count (X-WP-TotalPages). */
export async function getWebStoriesPage(page: number, perPage: number): Promise<{ stories: WebStory[]; totalPages: number }> {
  "use cache: remote";
  cacheLife(LIST_LIFE);
  cacheTag("wordpress-web-stories");
  const url = `${wpJsonRoot()}/web-stories/v1/web-story?per_page=${perPage}&page=${page}&_fields=id,link,title,story_poster`;
  const { data, totalPages } = await fetchJsonWithPages<unknown[]>(url);
  return { stories: data.map(normalizeStory), totalPages };
}

/** Web stories live under wp-json/web-stories/v1, not wp/v2. */
export async function getWebStories(perPage: number): Promise<WebStory[]> {
  "use cache: remote";
  cacheLife(LIST_LIFE);
  cacheTag("wordpress-web-stories");
  const url = `${wpJsonRoot()}/web-stories/v1/web-story?per_page=${perPage}&_fields=id,link,title,story_poster`;
  const data = await fetchJson<unknown[]>(url);
  return data.map(normalizeStory);
}


export type WpAuthor = { id: number; name: string; slug: string };

/** An author with their WordPress bio (plain text; empty when none is set). */
export type WpAuthorProfile = WpAuthor & { bio: string };

/** One author by slug, or null when there is no such public author. */
export async function getAuthorBySlug(slug: string): Promise<WpAuthorProfile | null> {
  "use cache: remote";
  cacheLife(USER_LIFE);
  cacheTag("wordpress-users");
  const data = await fetchJson<{ id: number; name: string; slug: string; description?: string }[]>(
    `${apiBase()}/users?slug=${encodeURIComponent(slug)}&_fields=id,name,slug,description`,
  );
  // A non-array answer is WordPress failing, not "no such author": throw so it never reads as a 404.
  if (!Array.isArray(data)) throw new Error("Unexpected answer for author slug lookup");
  const u = data[0];
  if (!u || u.slug === "admin" || !u.name.trim()) return null;
  return { id: u.id, name: decodeEntities(u.name).trim(), slug: u.slug, bio: stripTags(u.description ?? "") };
}

/** Newest posts by one author (posts only: the vrat-katha type ignores the author filter), plus the total. */
export async function getAuthorPostsPage(authorId: number, page: number, perPage: number): Promise<PostsPage> {
  "use cache: remote";
  cacheLife(LIST_LIFE);
  cacheTag("wordpress-posts");
  const url = `${apiBase()}/posts?_embed=wp:featuredmedia,wp:term&per_page=${perPage}&page=${page}&author=${authorId}&_fields=id,title,excerpt,link,date,_links,_embedded`;
  const { data, totalPages, total } = await fetchJsonWithPages<unknown[]>(url);
  return { posts: data.map(normalizePost), totalPages, total };
}

/** Public WordPress authors (the site account "admin" is excluded). */
export async function getAuthors(): Promise<WpAuthor[]> {
  "use cache: remote";
  cacheLife(USER_LIFE);
  cacheTag("wordpress-users");
  const data = await fetchJson<WpAuthor[]>(`${apiBase()}/users?per_page=50&_fields=id,name,slug`);
  return data
    .filter((u) => u.slug !== "admin" && u.name.trim())
    .map((u) => ({ id: u.id, name: decodeEntities(u.name).trim(), slug: u.slug }));
}

/**
 * Site search (WordPress `search=`, ranked by relevance) across articles and vrat kathas.
 * Returns up to `limit` results — articles first, then kathas — plus the combined total.
 * Plain "use cache": the key is free text, so a shared store would fill with entries nobody reads again.
 */
export async function searchContent(query: string, limit: number): Promise<{ posts: Post[]; total: number }> {
  "use cache";
  cacheLife(LIST_LIFE);
  cacheTag("wordpress-posts", "wordpress-vrat-katha");
  const q = encodeURIComponent(query);
  const perPage = Math.min(100, limit);
  const [posts, vrat] = await Promise.all([
    fetchJsonWithPages<unknown[]>(`${apiBase()}/posts?_embed=wp:featuredmedia,wp:term&search=${q}&per_page=${perPage}&${LIST_FIELDS}`),
    fetchJsonWithPages<unknown[]>(`${apiBase()}/vrat-katha?_embed=wp:featuredmedia&search=${q}&per_page=${perPage}&${LIST_FIELDS}`),
  ]);
  return {
    posts: [...posts.data, ...vrat.data].slice(0, limit).map(normalizePost),
    total: posts.total + vrat.total,
  };
}