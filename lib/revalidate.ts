/**
 * Cache tags and the publish-webhook contract shared by the cached WordPress readers (lib/wordpress.ts) and
 * POST /api/revalidate (app/api/revalidate/route.ts). Pure on purpose (only node:crypto), so node:test can load it.
 */
import { createHash, timingSafeEqual } from "node:crypto";

/** Tags on list-style readers. Item readers use itemTag() so saving one post doesn't drop every cached post. */
export const TAGS = {
  postsList: "wordpress-posts",
  vratList: "wordpress-vrat-katha",
  permalinks: "wordpress-permalinks",
  /** Sitemaps and the feed (getWpText in lib/seo.ts). */
  sitemaps: "wordpress-sitemaps",
} as const;

/** Next ignores a tag longer than this, so longer ones are replaced by a hash. */
const MAX_TAG = 256;

/** The webhook's type names (the mu-plugin sends the WordPress post type) and their REST bases. */
const REST_BASE = { post: "posts", "vrat-katha": "vrat-katha", page: "pages" } as const;

type SaveType = keyof typeof REST_BASE;

export type SaveEvent = {
  type: SaveType;
  slug: string;
  /** Local path of the item's permalink ("/gods/maa-kali/"); empty when WordPress sent no link. */
  path: string;
  /** Path the item had under its previous slug, only when the slug changed. */
  previousPath: string;
  oldSlug?: string;
};

/** 64-bit FNV-1a as 16 hex chars: a short, stable stand-in for a tag part that is too long. */
function hash(input: string): string {
  let h = BigInt("0xcbf29ce484222325");
  for (const byte of new TextEncoder().encode(input)) {
    h ^= BigInt(byte);
    h = BigInt.asUintN(64, h * BigInt("0x100000001b3"));
  }
  return h.toString(16).padStart(16, "0");
}

function decode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function withPrefix(prefix: string, value: string): string {
  const tag = `${prefix}:${value}`;
  return tag.length > MAX_TAG ? `${prefix}:h-${hash(value)}` : tag;
}

/** Cache tag of one post / vrat katha / page: "wp-posts:<slug>". The slug is decoded and lower-cased. */
export function itemTag(type: "posts" | "vrat-katha" | "pages", slug: string): string {
  return withPrefix(`wp-${type}`, decode(slug).toLowerCase());
}

/** Cache tag of the live <head> read for a path: "wp-head:/a/b". Trailing slashes are ignored. */
export function headTag(path: string): string {
  const key = decode(path).replace(/\/+$/, "").toLowerCase() || "/";
  return withPrefix("wp-head", key);
}

/** True when both are non-empty and equal. Hashes first so the comparison is constant-time for any length. */
export function secretMatches(provided: string | null | undefined, expected: string | null | undefined): boolean {
  if (!provided || !expected) return false;
  const a = createHash("sha256").update(provided).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

/** The token of an "Authorization: Bearer <token>" header, or null. */
export function bearerToken(header: string | null | undefined): string | null {
  const match = header?.match(/^Bearer\s+(\S+)\s*$/i);
  return match ? match[1] : null;
}

function isSlug(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= 200;
}

/**
 * Validates the webhook body: { type: "post" | "vrat-katha" | "page", slug, link?, old_slug? }. Null when it isn't
 * one we understand. `link` is the full permalink (may be empty); only its path is used.
 */
export function parseSaveEvent(body: unknown): SaveEvent | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  if (typeof b.type !== "string" || !Object.hasOwn(REST_BASE, b.type)) return null;
  if (!isSlug(b.slug)) return null;
  if (b.old_slug !== undefined && !isSlug(b.old_slug)) return null;

  let path = "";
  if (b.link !== undefined && b.link !== "") {
    if (typeof b.link !== "string") return null;
    try {
      path = new URL(b.link).pathname;
    } catch {
      return null;
    }
    if (!path.startsWith("/") || path.length > 2048) return null;
  }
  const event: SaveEvent = { type: b.type as SaveType, slug: b.slug, path, previousPath: "" };
  if (b.old_slug !== undefined) {
    event.oldSlug = b.old_slug;
    if (path) event.previousPath = path.replace(/[^/]+(\/*)$/, `${encodeURIComponent(b.old_slug)}$1`);
  }
  return event;
}

/**
 * Tags to drop for a save. `immediate` (the saved item itself, and its old slug/path if they changed) must be
 * expired now so the editor sees the change; `background` (listings, the permalink index) can be served stale
 * while they refresh. Every save changes the sitemaps and the feed, so those are always in `background`.
 */
export function tagsForEvent(ev: SaveEvent): { immediate: string[]; background: string[] } {
  const base = REST_BASE[ev.type];
  const immediate = [itemTag(base, ev.slug)];
  if (ev.path) immediate.push(headTag(ev.path));
  if (ev.oldSlug) immediate.push(itemTag(base, ev.oldSlug));
  if (ev.previousPath) immediate.push(headTag(ev.previousPath));
  const list = base === "posts" ? [TAGS.postsList] : base === "vrat-katha" ? [TAGS.vratList] : [];
  return { immediate: [...new Set(immediate)], background: [...list, TAGS.permalinks, TAGS.sitemaps] };
}
