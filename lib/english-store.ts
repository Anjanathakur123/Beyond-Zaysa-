import { cacheLife, cacheTag } from "next/cache";
import { cardHash, cardKey, itemKey, parseStoredCard, parseStoredItem, sourceHash, toEnglishFullPost } from "./english-content";
import type { StoredEnglishCard, StoredEnglishItem } from "./english-content";
import { cardSource, translationSource } from "./post-body";
import { englishTag } from "./revalidate";
import type { ItemType } from "./revalidate";
import { safeResult } from "./safe";
import type { Result } from "./safe";
import { THIRTY_DAYS } from "./wordpress";
import type { FullPost, Post } from "./wordpress";

/**
 * Reads the English version of an item from Vercel Blob (written once by lib/english-job.ts). A page view only ever
 * reads here and never translates. Files are public, so reading is a plain fetch of ENGLISH_BLOB_BASE_URL + key: no
 * SDK and no token (BLOB_READ_WRITE_TOKEN stays with the job).
 */

/** A stored file never changes (its key holds the hash of the Hindi text): the same lifetimes as the built-in "max" profile. */
const FOUND_LIFE = { stale: 300, revalidate: THIRTY_DAYS, expire: 31536000 };
/** No English yet: asked again after 15 minutes, and the job's revalidateTag drops it sooner. */
const MISSING_LIFE = { stale: 60, revalidate: 900, expire: THIRTY_DAYS };
/** The store couldn't be read: kept for no time, so the next visit asks again (and a prerender leaves it to the request). */
const FAILED_LIFE = { stale: 0, revalidate: 0, expire: 0 };

/**
 * The stored file at `key`, or null when there is none (or no store is configured, as in the build and on a laptop).
 * Throws on any other answer, a bad body or a file that doesn't parse, so a failure is never taken for "no English".
 * Not cached: the readers below cache it, and the job calls it to see what is already stored.
 */
export async function fetchStored<T>(key: string, parse: (json: unknown) => T | null): Promise<T | null> {
  const base = process.env.ENGLISH_BLOB_BASE_URL;
  if (!base) return null;
  const res = await fetch(`${base.replace(/\/+$/, "")}/${key}`, { signal: AbortSignal.timeout(8000) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`English store answered ${res.status} for ${key}`);
  const stored = parse(await res.json());
  if (!stored) throw new Error(`English store has a malformed file at ${key}`);
  return stored;
}

/**
 * The stored file at `key` as a cached result: found, null for none, or `ok: false` when the store can't be read. A
 * failure is returned, never thrown: an error thrown out of a "use cache" function is reported as a render error, and
 * Next answers the page with HTTP 500 even when the caller catches it.
 */
async function readStored<T>(key: string, parse: (json: unknown) => T | null): Promise<Result<T | null>> {
  const result = await safeResult(fetchStored(key, parse));
  cacheLife(!result.ok ? FAILED_LIFE : result.data ? FOUND_LIFE : MISSING_LIFE);
  return result;
}

/** The whole English item translated from the Hindi text with this hash (see readStored). Kept for a year once found. */
async function getEnglishItem(id: number, hash: string): Promise<Result<StoredEnglishItem | null>> {
  "use cache: remote";
  cacheTag(englishTag(id));
  return readStored(itemKey(id, hash), parseStoredItem);
}

/** The English title and excerpt translated from the Hindi card text with this hash (see readStored). */
async function getEnglishCard(id: number, hash: string): Promise<Result<StoredEnglishCard | null>> {
  "use cache: remote";
  cacheTag(englishTag(id));
  return readStored(cardKey(id, hash), parseStoredCard);
}

/**
 * The Hindi item with its title, excerpt and body in English; null when it has no English for its current Hindi text
 * (never translated, or edited since); `ok: false` when the store can't be read right now.
 */
export async function englishFor(item: FullPost, type: ItemType): Promise<Result<FullPost | null>> {
  const stored = await getEnglishItem(item.id, sourceHash(translationSource(item, type)));
  if (!stored.ok) return stored;
  return { ok: true, data: stored.data ? toEnglishFullPost(item, stored.data) : null };
}

/**
 * The cards with English title and excerpt where they have them (each looked up on its own, in parallel); the rest,
 * and every card whose English can't be read right now, stay Hindi.
 */
export async function englishCards<T extends Post>(posts: T[]): Promise<T[]> {
  const stored = await Promise.all(posts.map((post) => getEnglishCard(post.id, cardHash(cardSource(post)))));
  return posts.map((post, i) => {
    const english = stored[i];
    return english.ok && english.data ? { ...post, title: english.data.title, excerpt: english.data.excerpt } : post;
  });
}
