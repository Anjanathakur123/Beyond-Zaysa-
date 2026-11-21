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
  /** Raw `content.rendered` HTML. */
  content: string;
  /** Full-size featured image URL (hero background), if any. */
  hero: string | null;
};

export type PostsPage = { posts: Post[]; totalPages: number };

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
  moonIcon: string | null;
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
function wpJsonRoot(): string {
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

async function fetchJsonWithPages<T>(url: string): Promise<{ data: T; totalPages: number }> {
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  // WP answers 400 (rest_post_invalid_page_number) for pages past the end; treat as an empty page.
  if (res.status === 400) return { data: [] as unknown as T, totalPages: 0 };
  if (!res.ok) throw new Error(`Request failed (${res.status}) for ${new URL(url).pathname}`);
  return { data: (await res.json()) as T, totalPages: Number(res.headers.get("x-wp-totalpages") ?? "1") || 1 };
}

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
    title: decodeEntities(String(raw.title?.rendered ?? "")).trim(),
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
  const { data, totalPages } = await fetchJsonWithPages<unknown[]>(url);
  return { posts: data.map(normalizePost), totalPages };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeFull(raw: any): FullPost {
  const media = raw?._embedded?.["wp:featuredmedia"]?.[0];
  return {
    ...normalizePost(raw),
    slug: String(raw.slug ?? ""),
    content: String(raw.content?.rendered ?? ""),
    hero: media && !media.code && media.source_url ? String(media.source_url) : null,
  };
}

async function getBySlug(type: "posts" | "vrat-katha" | "pages", slug: string): Promise<FullPost | null> {
  const data = await fetchJson<unknown[]>(`${apiBase()}/${type}?_embed=wp:featuredmedia,wp:term&slug=${encodeURIComponent(slug)}`);
  return data.length > 0 ? normalizeFull(data[0]) : null;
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
  const url = `${apiBase()}/vrat-katha?_embed=wp:featuredmedia&per_page=${perPage}&page=${page}&categories=${categoryId}`;
  const { data, totalPages } = await fetchJsonWithPages<unknown[]>(url);
  return { posts: data.map(normalizePost), totalPages };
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

/* ------------------------------------------------------------------ */
/* Panchang                                                            */
/* ------------------------------------------------------------------ */

function textOf(block: string, cls: string): string {
  const m = block.match(new RegExp(`class="${cls}"[^>]*>([\\s\\S]*?)<\\/`));
  return m ? stripTags(m[1]).replace(/,+$/, "").trim() : "";
}

/**
 * TODO: STOPGAP. The panchang is rendered server-side by a WordPress shortcode and is not in
 * the REST API, so we scrape the live homepage HTML. Replace this with a proper WP JSON
 * endpoint (e.g. /wp-json/beyondzasya/v1/panchang) as soon as one exists.
 * Returns null on any failure; the UI then shows a calm fallback.
 */
export async function getPanchang(): Promise<Panchang | null> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 3600, expire: 86400 });
  cacheTag("panchang");
  try {
    const res = await fetch("https://beyondzasya.com/", { signal: AbortSignal.timeout(15000) });
    if (!res.ok) return null;
    const html = await res.text();
    const start = html.indexOf('<div class="panchangData">');
    if (start === -1) return null;
    const block = html.slice(start, start + 5000);

    const day = textOf(block, "day");
    const month = textOf(block, "month");
    if (!day || !month) return null;

    const rows: Panchang["rows"] = [];
    const rowRe = /<strong class="bold_data">([\s\S]*?)<\/strong>\s*<span class="normal_data">([\s\S]*?)<\/span>/g;
    for (const m of block.matchAll(rowRe)) {
      rows.push({ label: stripTags(m[1]), value: stripTags(m[2]) });
    }
    if (rows.length === 0) return null;

    // The live icon URL is malformed ("https://www.drikpanchang.comhttps://static.drikp.com/..."), keep only the real part.
    const moon = block.match(/https:\/\/static\.drikp\.com\/[^"'\s]+?\.png/);

    return {
      day,
      month,
      paksha: textOf(block, "paksha"),
      tithi: textOf(block, "tithi"),
      samvata: textOf(block, "samvata"),
      moonIcon: moon ? moon[0] : null,
      rows,
    };
  } catch {
    return null;
  }
}
