/**
 * The stored English version of a WordPress item (a JSON file in Vercel Blob, written by lib/english-job.ts and read
 * by lib/english-store.ts): its keys, its shape, and the hashes that tie a file to the Hindi text it was translated
 * from. Pure on purpose (node:crypto and plain modules only), so node:test can load it.
 *
 * Files are content-addressed: the key holds a hash of the Hindi text. An edit that changes the text gets a new key,
 * and an old file can never be shown against newer Hindi.
 */
import { createHash } from "node:crypto";
import { stripTags } from "./html-text.ts";
import { isItemType } from "./revalidate.ts";
import type { ItemType } from "./revalidate.ts";
import { stripActiveContent } from "./sanitize-html.ts";
import type { FullPost } from "./wordpress.ts";

const SCHEMA_VERSION = 1;

/** The Hindi text of an item as it is translated: the title and excerpt cleaned for translation, and the body HTML. */
export type TranslationSource = { title: string; excerpt: string; html: string };

/** A whole item: title, excerpt and body. */
export type StoredEnglishItem = {
  v: typeof SCHEMA_VERSION;
  id: number;
  type: ItemType;
  slug: string;
  sourceHash: string;
  title: string;
  excerpt: string;
  /** Sanitised HTML of the translated body (the same shape as the Hindi source). */
  content: string;
  /** What produced it, e.g. "cloudflare:@cf/meta/m2m100-1.2b" or "import". */
  engine: string;
  translatedAt: string;
};

/** Just the title and excerpt: what a list card shows, small enough to read once per card. */
export type StoredEnglishCard = {
  v: typeof SCHEMA_VERSION;
  id: number;
  cardHash: string;
  title: string;
  excerpt: string;
};

/** The English text of an item: what the job makes and what an import brings. */
export type EnglishText = Pick<StoredEnglishItem, "title" | "excerpt" | "content">;

/** A translation made elsewhere (e.g. by a person or another tool) for the Hindi text with `sourceHash`. */
export type ImportedTranslation = EnglishText & { type: ItemType; slug: string; sourceHash: string };

/** First 16 hex digits of the SHA-256 of the parts, in order. */
function shortHash(parts: string[]): string {
  return createHash("sha256").update(parts.join("\u0000")).digest("hex").slice(0, 16);
}

function normalise(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** Hash of what a visitor reads of an item. Tags, attributes and spacing are left out, so a markup-only edit keeps it. */
export function sourceHash({ title, excerpt, html }: TranslationSource): string {
  return shortHash([normalise(title), normalise(excerpt), stripTags(html)]);
}

/**
 * How much of an excerpt a card's hash reads. WordPress cuts an automatic excerpt at 25 or 55 words depending on the
 * other posts in the same list, so only words that are there in both count.
 */
const CARD_EXCERPT_WORDS = 20;

/** Hash of a card's title and the start of its excerpt: a list has no body, so a card is checked against these two alone. */
export function cardHash({ title, excerpt }: Pick<TranslationSource, "title" | "excerpt">): string {
  return shortHash([normalise(title), normalise(excerpt).split(" ").slice(0, CARD_EXCERPT_WORDS).join(" ")]);
}

export function itemKey(id: number, hash: string): string {
  return `en/v${SCHEMA_VERSION}/item/${id}/${hash}.json`;
}

export function cardKey(id: number, hash: string): string {
  return `en/v${SCHEMA_VERSION}/card/${id}/${hash}.json`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const isId = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value > 0;
const isHash = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{16}$/.test(value);
const isText = (value: unknown): value is string => typeof value === "string";
const isTitle = (value: unknown): value is string => isText(value) && value.trim() !== "";

/** A stored whole item, or null when `json` isn't one (wrong version, a missing field, an empty title). */
export function parseStoredItem(json: unknown): StoredEnglishItem | null {
  if (!isRecord(json) || json.v !== SCHEMA_VERSION) return null;
  const { id, type, slug, sourceHash: hash, title, excerpt, content, engine, translatedAt } = json;
  if (!isId(id) || !isItemType(type) || !isTitle(slug) || !isHash(hash)) return null;
  if (!isTitle(title) || !isText(excerpt) || !isText(content) || !isTitle(engine) || !isTitle(translatedAt)) return null;
  // Cleaned again on the way in: the job stores clean HTML, but a file changed in the store by hand must not run code on the page.
  return { v: SCHEMA_VERSION, id, type, slug, sourceHash: hash, title, excerpt, content: stripActiveContent(content), engine, translatedAt };
}

/** A stored card, or null when `json` isn't one. */
export function parseStoredCard(json: unknown): StoredEnglishCard | null {
  if (!isRecord(json) || json.v !== SCHEMA_VERSION) return null;
  const { id, cardHash: hash, title, excerpt } = json;
  if (!isId(id) || !isHash(hash) || !isTitle(title) || !isText(excerpt)) return null;
  return { v: SCHEMA_VERSION, id, cardHash: hash, title, excerpt };
}

/** The stored card of a stored item: same title and excerpt, keyed by the card hash of the Hindi source. */
export function toStoredCard(item: StoredEnglishItem, hash: string): StoredEnglishCard {
  return { v: SCHEMA_VERSION, id: item.id, cardHash: hash, title: item.title, excerpt: item.excerpt };
}

/** A new stored item: the translation of `hindi`, with its source hash and the moment it was made. */
export function toStoredItem(
  hindi: Pick<FullPost, "id" | "slug">,
  type: ItemType,
  hash: string,
  english: EnglishText & Pick<StoredEnglishItem, "engine">,
  translatedAt = new Date().toISOString(),
): StoredEnglishItem {
  return { v: SCHEMA_VERSION, id: hindi.id, type, slug: hindi.slug, sourceHash: hash, ...english, translatedAt };
}

/** The Hindi item with its title, excerpt and body replaced by the English ones; everything else (images, dates, links) is kept. */
export function toEnglishFullPost(hindi: FullPost, stored: StoredEnglishItem): FullPost {
  return { ...hindi, title: stored.title, excerpt: stored.excerpt, content: stored.content };
}
