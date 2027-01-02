import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { toEnglishPath, type Lang } from "./english-path";
import { SITE_ORIGIN } from "./routes";
import { TAGS, headTag } from "./revalidate";
import { THIRTY_DAYS, decodeEntities, wpJsonRoot, wpOrigin } from "./wordpress";

/** Parsed Rank Math head: Next metadata, raw JSON-LD strings and the meta description. */
export type SeoHead = { metadata: Metadata; jsonLd: string[]; description: string | null };

/** WordPress URL for a public path, with a trailing slash ("/" gives the origin and a slash). */
export function wpLink(path: string): string {
  const clean = path.replace(/^\/+/, "").replace(/\/+$/, "");
  return clean ? `${wpOrigin()}/${clean}/` : `${wpOrigin()}/`;
}

/** Canonical URL on the public site (https://beyondzasya.com/a/b/); accepts a path or an absolute URL. */
export function absoluteCanonical(pathOrUrl: string): string {
  let path = pathOrUrl;
  if (/^https?:\/\//i.test(pathOrUrl) || pathOrUrl.startsWith("//")) {
    try {
      path = new URL(pathOrUrl, SITE_ORIGIN).pathname;
    } catch {
      /* treat as a path */
    }
  }
  path = `/${path.replace(/^\/+/, "")}`;
  return `${SITE_ORIGIN}${path.endsWith("/") ? path : `${path}/`}`;
}

/** Canonical URL of a page's English twin: https://beyondzasya.com/en/a/b/ for the Hindi path (or link) /a/b/. */
export function englishUrl(hindiPath: string): string {
  return absoluteCanonical(toEnglishPath(new URL(absoluteCanonical(hindiPath)).pathname));
}

/** hreflang alternates of a page that exists in both languages: Hindi, English, and Hindi as the default. */
export function languageAlternates(hindiPath: string): Record<string, string> {
  const hindi = absoluteCanonical(hindiPath);
  return { hi: hindi, en: englishUrl(hindiPath), "x-default": hindi };
}

/** `metadata` with the hreflang links added when the page has an English twin; its canonical is kept. */
export function withLanguages(metadata: Metadata, hindiPath: string, hasEnglish: boolean): Metadata {
  if (!hasEnglish) return metadata;
  return { ...metadata, alternates: { ...metadata.alternates, languages: languageAlternates(hindiPath) } };
}

/** The title as plain text (for Open Graph), whichever form Next metadata gives it. */
function plainTitle(title: Metadata["title"]): string | undefined {
  if (!title) return undefined;
  if (typeof title === "string") return title;
  return "absolute" in title ? title.absolute : title.default;
}

/**
 * The share image of a page that has none of its own (public/images/site/share-default.jpg). On Vercel it is served from
 * the project's production domain, which answers before beyondzasya.com is moved to this app (and is beyondzasya.com
 * once it has been, after a redeploy).
 */
export function defaultShareImage() {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return {
    url: `${host ? `https://${host}` : SITE_ORIGIN}/images/site/share-default.jpg`,
    width: 1200,
    height: 630,
    alt: "Beyond Zasya",
    type: "image/jpeg",
  };
}

/**
 * `metadata` with the default share image when its Open Graph has none. Per page, not in the layout: Next replaces
 * `openGraph` as a whole, so a page's own would drop an inherited image.
 */
export function withShareImage(metadata: Metadata): Metadata {
  const images = (metadata.openGraph as { images?: unknown } | null | undefined)?.images;
  if (Array.isArray(images) ? images.length > 0 : images) return metadata;
  return { ...metadata, openGraph: { ...metadata.openGraph, images: [defaultShareImage()] } as Metadata["openGraph"] };
}

/** What an English page says about itself. `path` is the Hindi twin's path (or link); the page's own URL is its /en/ twin. */
export type EnglishPage = {
  path: string;
  title: Metadata["title"];
  description?: string | null;
  image?: string;
  type?: "website" | "article";
};

/**
 * Metadata of an indexable English page: its own canonical (self), hreflang to the Hindi twin and itself, and Open
 * Graph in en_US. Rank Math describes only the Hindi pages, so there is no head to copy here.
 */
export function englishMetadata({ path, title, description, image, type = "website" }: EnglishPage): Metadata {
  const url = englishUrl(path);
  const text = description || undefined;
  return withShareImage({
    title,
    description: text,
    alternates: { canonical: url, languages: languageAlternates(path) },
    openGraph: {
      type,
      locale: "en_US",
      url,
      title: plainTitle(title),
      description: text,
      ...(image ? { images: [{ url: image }] } : {}),
    },
  });
}

/** Replaces the WordPress origin with the public one (plain, protocol-relative and JSON-escaped forms). */
export function toPublicUrls(text: string): string {
  const wp = wpOrigin();
  if (wp === SITE_ORIGIN) return text;
  const host = new URL(wp).host;
  const pub = new URL(SITE_ORIGIN).host;
  const esc = host.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text.replace(new RegExp(`(https?:)?(\\\\?/\\\\?/)${esc}`, "gi"), (_m, proto: string | undefined, slashes: string) =>
    `${proto ? "https:" : ""}${slashes}${pub}`,
  );
}

/**
 * Rank Math's organization settings still name the staging site and the legal name "admin"; its JSON-LD repeats them
 * on every page. Corrected here until they are fixed in WordPress (Rank Math > Titles & Meta > Local SEO).
 */
export function fixOrganization(head: string): string {
  return head
    .replace(/https?:(\\?\/\\?\/)staging\.beyondzasya\.com/gi, "https:$1beyondzasya.com")
    .replace(/("legalName"\s*:\s*)"admin"/g, '$1"Zasya Solutions"');
}

type OgImage = { url: string; secureUrl?: string; width?: number; height?: number; alt?: string; type?: string };

/** Parses the head HTML Rank Math returns into Next metadata, JSON-LD and the description. Pure. */
export function parseRankMathHead(head: string): SeoHead | null {
  const rawTitle = head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  const title = rawTitle ? decodeEntities(rawTitle).trim() : "";
  if (!title) return null;

  const metadata: Metadata = { title: { absolute: title } };
  let description: string | null = null;
  const og: Record<string, unknown> = {};
  const images: OgImage[] = [];
  const tags: string[] = [];
  const authors: string[] = [];
  const twitter: Record<string, unknown> = {};
  const other: Record<string, string> = {};
  let sawOg = false;

  for (const m of head.matchAll(/<(meta|link)\b([^>]*)>/gi)) {
    const tag = m[1].toLowerCase();
    const attrs: Record<string, string> = {};
    for (const a of m[2].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
      attrs[a[1].toLowerCase()] = decodeEntities(a[2] ?? a[3] ?? "");
    }
    if (tag === "link") {
      if (attrs.rel?.toLowerCase() === "canonical" && attrs.href) metadata.alternates = { canonical: attrs.href };
      continue;
    }
    const key = (attrs.name ?? attrs.property ?? "").toLowerCase();
    const content = attrs.content;
    if (!key || content === undefined) continue;
    if (key === "description") {
      description = content.trim() || null;
      if (description) metadata.description = description;
    } else if (key === "robots") {
      metadata.robots = content;
    } else if (key.startsWith("og:")) {
      if (key === "og:updated_time") continue;
      sawOg = true;
      const last = images[images.length - 1];
      switch (key) {
        case "og:type": og.type = content; break;
        case "og:title": og.title = content; break;
        case "og:description": og.description = content; break;
        case "og:url": og.url = content; break;
        case "og:site_name": og.siteName = content; break;
        case "og:locale": og.locale = content; break;
        case "og:image": images.push({ url: content }); break;
        case "og:image:secure_url": if (last) last.secureUrl = content; break;
        case "og:image:width": if (last) last.width = Number(content) || undefined; break;
        case "og:image:height": if (last) last.height = Number(content) || undefined; break;
        case "og:image:alt": if (last) last.alt = content; break;
        case "og:image:type": if (last) last.type = content; break;
      }
    } else if (key.startsWith("article:")) {
      switch (key) {
        case "article:published_time": og.publishedTime = content; break;
        case "article:modified_time": og.modifiedTime = content; break;
        case "article:section": og.section = content; break;
        case "article:tag": tags.push(content); break;
        case "article:author": authors.push(content); break;
      }
    } else if (key.startsWith("twitter:")) {
      switch (key) {
        case "twitter:card": twitter.card = content; break;
        case "twitter:title": twitter.title = content; break;
        case "twitter:description": twitter.description = content; break;
        case "twitter:image": twitter.images = [content]; break;
        case "twitter:site": twitter.site = content; break;
        case "twitter:creator": twitter.creator = content; break;
        default: if (/^twitter:(label|data)\d+$/.test(key)) other[key] = content;
      }
    }
  }

  if (sawOg) {
    const isArticle = og.type === "article";
    const openGraph: Record<string, unknown> = { ...og };
    if (!isArticle) {
      delete openGraph.publishedTime;
      delete openGraph.modifiedTime;
      delete openGraph.section;
    } else {
      if (tags.length) openGraph.tags = tags;
      if (authors.length) openGraph.authors = authors;
    }
    if (images.length) openGraph.images = images;
    metadata.openGraph = openGraph as Metadata["openGraph"];
  }
  if (Object.keys(twitter).length) metadata.twitter = twitter as Metadata["twitter"];
  if (Object.keys(other).length) metadata.other = other;

  const jsonLd: string[] = [];
  for (const m of head.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    const raw = m[1].trim();
    if (raw) jsonLd.push(raw);
  }
  return { metadata, jsonLd, description };
}

/** What one Rank Math read found: a head (or none, when WordPress answered without one), or a failed read. */
type HeadRead = { ok: true; head: SeoHead | null } | { ok: false };

/** Success and "WordPress has no head for this URL": checked again about every 6 hours. */
const HEAD_LIFE = { stale: 3600, revalidate: 21600, expire: THIRTY_DAYS };
/** WordPress could not be read: retried after 5 minutes, so one outage doesn't pin an empty head for hours. */
const HEAD_RETRY_LIFE = { stale: 300, revalidate: 300, expire: THIRTY_DAYS };

/** Asks Rank Math for the head and tells "could not read WordPress" (network, timeout, bad status or body) apart from "no head". */
async function readSeoHead(wpUrl: string): Promise<HeadRead> {
  try {
    const res = await fetch(`${wpJsonRoot()}/rankmath/v1/getHead?url=${encodeURIComponent(wpUrl)}`, {
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { ok: false };
    const json = (await res.json()) as { success?: boolean; head?: unknown } | null;
    if (json?.success !== true || typeof json.head !== "string") return { ok: false };
    const head = parseRankMathHead(fixOrganization(toPublicUrls(json.head)));
    // Rank Math answers a URL WordPress doesn't have with its 404 head ("Page not found", noindex), which names no URL.
    // A real page's head always does: a canonical, or only og:url when the page is noindexed.
    const namesUrl = head?.metadata.alternates?.canonical || head?.metadata.openGraph?.url;
    return { ok: true, head: namesUrl ? head : null };
  } catch {
    return { ok: false };
  }
}

/**
 * Rank Math head for a WordPress URL (headless endpoint), or null when unavailable; callers use a fallback.
 * Tagged with the path's headTag so a save in WordPress expires it (lib/revalidate.ts). Never throws; a failed
 * read is cached only briefly.
 */
export async function getSeoHead(wpUrl: string): Promise<SeoHead | null> {
  "use cache: remote";
  cacheTag("wordpress-head", headTag(new URL(wpUrl).pathname));
  const read = await readSeoHead(wpUrl);
  cacheLife(read.ok ? HEAD_LIFE : HEAD_RETRY_LIFE);
  return read.ok ? read.head : null;
}

/**
 * Metadata for a public path: Rank Math's head when available, else `fallback` with the canonical set to the
 * public URL. `wpUrl` is the WordPress URL to ask Rank Math about.
 */
export async function seoMetadata(publicPath: string, fallback: Metadata, wpUrl: string = wpLink(publicPath)): Promise<Metadata> {
  const head = await getSeoHead(wpUrl);
  if (head) return withShareImage(head.metadata);
  const canonical = absoluteCanonical(publicPath);
  return withShareImage({
    ...fallback,
    alternates: { canonical },
    openGraph: fallback.openGraph && { ...fallback.openGraph, url: canonical },
  });
}

/** The head fields a page's copy gives for one language. */
export type PageHead = {
  title: Metadata["title"];
  description?: string;
  /** Hindi only: use this description even when Rank Math has one (WordPress's is a stray word or two on some pages). */
  ownDescription?: boolean;
};

/** `metadata` with `description` everywhere it is given: the meta tag, Open Graph and Twitter. */
function withDescription(metadata: Metadata, description: string): Metadata {
  return {
    ...metadata,
    description,
    ...(metadata.openGraph && { openGraph: { ...metadata.openGraph, description } }),
    ...(metadata.twitter && { twitter: { ...metadata.twitter, description } }),
  };
}

/**
 * Metadata of a site page (explore, about, ...) in `lang`; both languages are whole pages, so each has its own self
 * canonical and hreflang to the other. Hindi: Rank Math's head when available, else `head.hi` (as seoMetadata), with
 * the public path as its canonical (WordPress may serve the page under another path). English: its title and
 * description from `head.en`, indexable.
 */
export async function pageMetadata(lang: Lang, publicPath: string, head: Record<Lang, PageHead>, wpUrl?: string): Promise<Metadata> {
  const { title, description, ownDescription } = head[lang];
  if (lang === "en") return englishMetadata({ path: publicPath, title, description });
  const found = await seoMetadata(publicPath, { title, description }, wpUrl);
  const metadata = ownDescription && description ? withDescription(found, description) : found;
  const withCanonical = { ...metadata, alternates: { ...metadata.alternates, canonical: absoluteCanonical(publicPath) } };
  return withLanguages(withCanonical, publicPath, true);
}

/** How long a cached sitemap is served before it is read again (WordPress's own, and the English ones built from them). */
export const SITEMAP_LIFE = { stale: 300, revalidate: 900, expire: 86400 };

/** Cached text from WordPress (sitemaps, feed) with its origin rewritten to the public one. Throws on failures so they aren't cached. */
export async function getWpText(path: string): Promise<{ status: 200 | 404; body: string }> {
  "use cache: remote";
  cacheLife(SITEMAP_LIFE);
  cacheTag(TAGS.sitemaps);
  const res = await fetch(`${wpOrigin()}${path}`, { signal: AbortSignal.timeout(15000) });
  if (res.status === 200) return { status: 200, body: toPublicUrls(await res.text()) };
  if (res.status === 404) return { status: 404, body: "" };
  throw new Error(`WordPress answered ${res.status} for ${path}`);
}
