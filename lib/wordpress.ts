import { cacheLife, cacheTag } from "next/cache";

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

export type Panchang = {
  day: string;
  month: string;
  paksha: string;
  tithi: string;
  samvata: string;
  /** Moon phase for the header disc: illuminated percent and whether it is waxing (Shukla). */
  moon: { percent: number; waxing: boolean };
  rows: { label: string; value: string }[];
};

/** Category ids (verified against the live site). */
export const CATEGORY_IDS = {
  news: 230,
  mythology: [6, 12, 10, 9],
  heritage: [7, 15, 11, 16],
  culture: [8, 13, 17, 14],
} as const;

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

/** wp-json root, e.g. https://beyondzasya.com/wp-json (the base minus the trailing /wp/v2). */
export function wpJsonRoot(): string {
  return apiBase().replace(/\/wp\/v2$/, "");
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  hellip: "…",
  ndash: "–",
  mdash: "—",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
};

export function decodeEntities(input: string): string {
  return input.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === "#") {
      const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : match;
    }
    return NAMED_ENTITIES[code.toLowerCase()] ?? match;
  });
}

export function stripTags(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

/** Plain-text excerpt without WordPress's trailing "[…]" / "[...]" more-marker. */
export function cleanExcerpt(html: string): string {
  const text = stripTags(html).replace(/\s*\[\s*(?:…|\.\.\.)\s*\]\s*$/u, "").trim();
  return text && text !== stripTags(html) ? `${text}…` : text;
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`Request failed (${res.status}) for ${new URL(url).pathname}`);
  return (await res.json()) as T;
}

async function fetchJsonWithPages<T>(url: string): Promise<{ data: T; totalPages: number; total: number }> {
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  // WP answers 400 (rest_post_invalid_page_number) for pages past the end; treat as an empty page.
  if (res.status === 400) return { data: [] as unknown as T, totalPages: 0, total: 0 };
  if (!res.ok) throw new Error(`Request failed (${res.status}) for ${new URL(url).pathname}`);
  return { data: (await res.json()) as T, totalPages: Number(res.headers.get("x-wp-totalpages") ?? "1") || 1,
    total: Number(res.headers.get("x-wp-total") ?? "0") || 0,
  };
}

/** Only what normalizePost reads. Drops `content` (the full katha text), which pushes big categories past
 *  Next's 2MB data-cache limit and makes the fetch come back empty. `_links` is needed for `_embed` to work. */
const LIST_FIELDS = "_fields=id,title,excerpt,link,date,_links,_embedded";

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
  return {
    id: raw.id,
    // Some WordPress titles end with the site name ("… | Beyond Zasya"); cards never show it.
    title: decodeEntities(String(raw.title?.rendered ?? "")).trim().replace(/\s*\|\s*Beyond\s*Zasya\s*$/i, ""),
    excerpt: cleanExcerpt(String(raw.excerpt?.rendered ?? "")),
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
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
  cacheTag("wordpress-posts");
  const url = `${apiBase()}/posts?_embed&per_page=${perPage}&categories=${categoryIds.join(",")}`;
  const data = await fetchJson<unknown[]>(url);
  return data.map(normalizePost);
}

/** One page of posts from the given category ids (parent + children), plus the total page count. */
export async function getPostsPage(categoryIds: number[], page: number, perPage: number): Promise<PostsPage> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
  cacheTag("wordpress-posts");
  const url = `${apiBase()}/posts?_embed=wp:featuredmedia,wp:term&per_page=${perPage}&page=${page}&categories=${categoryIds.join(",")}`;
  const { data, totalPages, total } = await fetchJsonWithPages<unknown[]>(url);
  return { posts: data.map(normalizePost), totalPages, total };
}

/**
 * Published post count per category id, from one lightweight categories request (WordPress keeps `count` up to
 * date). Used for the "N लेख" badges instead of one posts query per category, which could time out and read as 0.
 */
export async function getCategoryCounts(): Promise<Record<number, number>> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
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

async function getBySlug(type: "posts" | "vrat-katha" | "pages", slug: string): Promise<FullPost | null> {
  const data = await fetchJson<unknown[]>(`${apiBase()}/${type}?_embed=wp:featuredmedia,wp:term,author&slug=${encodeURIComponent(slug)}`);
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

/**
 * Permalink -> slug for every post and vrat katha. Some items have a custom permalink in WordPress that is not
 * their slug (e.g. slug "satayug-se-kaliyug", URL /stories/satayug-se-kaliyug-kyon-badla-insaan-ka-aakar), so
 * the URL's last segment can't always be looked up as a slug. Only slug + link are fetched, so this stays small.
 */
async function getPermalinkIndex(): Promise<Record<string, { type: "posts" | "vrat-katha"; slug: string }>> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
  cacheTag("wordpress-posts");
  cacheTag("wordpress-vrat-katha");
  const index: Record<string, { type: "posts" | "vrat-katha"; slug: string }> = {};
  for (const type of ["posts", "vrat-katha"] as const) {
    for (let page = 1; page <= 20; page++) {
      const { data, totalPages } = await fetchJsonWithPages<{ slug: string; link: string }[]>(
        `${apiBase()}/${type}?per_page=100&page=${page}&_fields=slug,link`,
      );
      for (const item of data) index[permalinkKey(item.link)] = { type, slug: item.slug };
      if (page >= totalPages || data.length === 0) break;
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
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 86400 });
  cacheTag("wordpress-posts");
  return getBySlug("posts", slug);
}

/** Single `vrat-katha` item by slug, or null. */
export async function getVratBySlug(slug: string): Promise<FullPost | null> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 86400 });
  cacheTag("wordpress-vrat-katha");
  return getBySlug("vrat-katha", slug);
}

/** WordPress page by slug, or null. */
export async function getPageBySlug(slug: string): Promise<FullPost | null> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 86400 });
  cacheTag("wordpress-pages");
  return getBySlug("pages", slug);
}

/**
 * The post's SEO meta description (Rank Math), used as the article dek. The REST API does not include it, so
 * this asks Rank Math's headless endpoint first, then reads the `<meta name="description">` of the WordPress
 * page itself. Null when neither answers (callers fall back to the excerpt).
 */
export async function getSeoDescription(link: string): Promise<string | null> {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 21600, expire: 604800 });
  cacheTag("wordpress-posts");
  const pick = (html: string) => {
    const tag = html.match(/<meta\s+name=["']description["'][^>]*>/i)?.[0];
    const content = tag?.match(/content=["']([^"']*)["']/i)?.[1];
    return content ? decodeEntities(content).trim() || null : null;
  };
  try {
    const res = await fetch(`${wpJsonRoot()}/rankmath/v1/getHead?url=${encodeURIComponent(link)}`, { signal: AbortSignal.timeout(8000) });
    if (res.ok) {
      const data = (await res.json()) as { head?: string };
      const found = data.head ? pick(data.head) : null;
      if (found) return found;
    }
  } catch {
    /* endpoint off or unreachable: try the page */
  }
  try {
    const res = await fetch(link, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    // the description sits in <head>; no need to keep the whole page
    const html = await res.text();
    return pick(html.slice(0, html.indexOf("</head>") > 0 ? html.indexOf("</head>") : 200000));
  } catch {
    return null;
  }
}

/** Links of the most recent posts and vrat kathas, for generateStaticParams. */
export async function getRecentLinks(perType: number): Promise<string[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
  cacheTag("wordpress-posts");
  const [posts, vrat] = await Promise.all([
    fetchJson<{ link: string }[]>(`${apiBase()}/posts?per_page=${perType}&_fields=link`),
    fetchJson<{ link: string }[]>(`${apiBase()}/vrat-katha?per_page=${perType}&_fields=link`),
  ]);
  return [...posts, ...vrat].map((p) => p.link);
}

/** Latest posts from any category. */
export async function getLatestPosts(perPage: number): Promise<Post[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
  cacheTag("wordpress-posts");
  const data = await fetchJson<unknown[]>(`${apiBase()}/posts?_embed&per_page=${perPage}`);
  return data.map(normalizePost);
}

/** Posts by slug, in the order given. Missing slugs are skipped. */
export async function getPostsBySlugs(slugs: string[]): Promise<Post[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
  cacheTag("wordpress-posts");
  const url = `${apiBase()}/posts?_embed&per_page=${slugs.length}&slug=${slugs.map(encodeURIComponent).join(",")}`;
  const data = await fetchJson<unknown[]>(url);
  const posts = data.map((raw) => ({ slug: String((raw as { slug?: string }).slug ?? ""), post: normalizePost(raw) }));
  return slugs.flatMap((slug) => posts.filter((p) => p.slug === slug).map((p) => p.post));
}

/** Latest items of the `vrat-katha` custom post type. */
export async function getVratKatha(perPage: number): Promise<Post[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
  cacheTag("wordpress-vrat-katha");
  const data = await fetchJson<unknown[]>(`${apiBase()}/vrat-katha?_embed&per_page=${perPage}`);
  return data.map(normalizePost);
}

/** One page of `vrat-katha` items in a vrat category, plus the total page count. */
export async function getVratPage(categoryId: number, page: number, perPage: number): Promise<PostsPage> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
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
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
  cacheTag("wordpress-vrat-katha");
  const data = await fetchJson<{ slug?: string }[]>(
    `${apiBase()}/vrat-katha?_embed=wp:featuredmedia&parent=${parentId}&per_page=100&${LIST_FIELDS},slug`,
  );
  return data.map((raw) => ({ ...normalizePost(raw), slug: String(raw.slug ?? "") }));
}

/** `vrat-katha` items by id (for posts that have no category). */
export async function getVratByIds(ids: number[]): Promise<Post[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
  cacheTag("wordpress-vrat-katha");
  if (ids.length === 0) return [];
  const data = await fetchJson<unknown[]>(`${apiBase()}/vrat-katha?_embed=wp:featuredmedia&include=${ids.join(",")}&per_page=${ids.length}&${LIST_FIELDS}`);
  return data.map(normalizePost);
}

/** Every published vrat katha (all categories, plus uncategorized ones), title/link/excerpt only — the search index. */
export async function getAllVratForSearch(): Promise<Post[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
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
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
  cacheTag("wordpress-web-stories");
  const url = `${wpJsonRoot()}/web-stories/v1/web-story?per_page=${perPage}&page=${page}&_fields=id,link,title,story_poster`;
  const { data, totalPages } = await fetchJsonWithPages<unknown[]>(url);
  return { stories: data.map(normalizeStory), totalPages };
}

/** Web stories live under wp-json/web-stories/v1, not wp/v2. */
export async function getWebStories(perPage: number): Promise<WebStory[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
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
  "use cache";
  cacheLife({ stale: 3600, revalidate: 86400, expire: 604800 });
  cacheTag("wordpress-users");
  const data = await fetchJson<{ id: number; name: string; slug: string; description?: string }[]>(
    `${apiBase()}/users?slug=${encodeURIComponent(slug)}&_fields=id,name,slug,description`,
  );
  const u = data[0];
  if (!u || u.slug === "admin" || !u.name.trim()) return null;
  return { id: u.id, name: decodeEntities(u.name).trim(), slug: u.slug, bio: stripTags(u.description ?? "") };
}

/** Newest posts by one author (posts only: the vrat-katha type ignores the author filter), plus the total. */
export async function getAuthorPostsPage(authorId: number, page: number, perPage: number): Promise<PostsPage> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
  cacheTag("wordpress-posts");
  const url = `${apiBase()}/posts?_embed=wp:featuredmedia,wp:term&per_page=${perPage}&page=${page}&author=${authorId}&_fields=id,title,excerpt,link,date,_links,_embedded`;
  const { data, totalPages, total } = await fetchJsonWithPages<unknown[]>(url);
  return { posts: data.map(normalizePost), totalPages, total };
}

/** Public WordPress authors (the site account "admin" is excluded). */
export async function getAuthors(): Promise<WpAuthor[]> {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 86400, expire: 604800 });
  cacheTag("wordpress-users");
  const data = await fetchJson<WpAuthor[]>(`${apiBase()}/users?per_page=50&_fields=id,name,slug`);
  return data
    .filter((u) => u.slug !== "admin" && u.name.trim())
    .map((u) => ({ id: u.id, name: decodeEntities(u.name).trim(), slug: u.slug }));
}

/**
 * Site search (WordPress `search=`, ranked by relevance) across articles and vrat kathas.
 * Returns up to `limit` results — articles first, then kathas — plus the combined total.
 */
export async function searchContent(query: string, limit: number): Promise<{ posts: Post[]; total: number }> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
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
