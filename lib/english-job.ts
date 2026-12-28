import { put } from "@vercel/blob";
import { revalidateTag } from "next/cache";
import { cardHash, cardKey, itemKey, parseStoredCard, parseStoredItem, sourceHash, toStoredCard, toStoredItem } from "./english-content";
import type { EnglishText, ImportedTranslation, StoredEnglishItem, TranslationSource } from "./english-content";
import { fetchStored } from "./english-store";
import { fromSegments, toSegments } from "./html-segments";
import { hasKnownName } from "./name-glossary";
import { translationSource } from "./post-body";
import { TAGS, englishTag, itemTypeOf } from "./revalidate";
import type { ItemType, SaveEvent } from "./revalidate";
import { stripActiveContent } from "./sanitize-html";
import { TRANSLATION_ENGINE, translateTexts } from "./translate";
import { fetchItemBySlug } from "./wordpress";
import type { FullPost } from "./wordpress";

/**
 * The writer of the English versions: server-only, run when WordPress saves an item (POST /api/revalidate, through
 * after()) and by the seed endpoint (POST /api/english). It translates an item once, cleans the result and stores it in
 * Vercel Blob; page views only read it (lib/english-store.ts). BLOB_READ_WRITE_TOKEN and the Cloudflare token are read
 * only here and by the SDK / translator it calls.
 */

/** Needed to store a translation. */
const STORE_ENV = ["BLOB_READ_WRITE_TOKEN", "ENGLISH_BLOB_BASE_URL"] as const;
/** Needed to translate and store one. */
export const TRANSLATE_ENV = [...STORE_ENV, "CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_AI_TOKEN"] as const;

/** The engine of a translation made elsewhere and imported: never made again by the model. */
const IMPORT_ENGINE = "import";

export type EnglishOutcome =
  | { status: "translated" | "unchanged" | "imported" | "missing" | "changed" }
  | { status: "skipped"; missing: string[] }
  | { status: "failed"; error: string };

/** The environment variables in `names` that are not set (names only, never values). */
export function missingEnv(names: readonly string[]): string[] {
  return names.filter((name) => !process.env[name]);
}

export const errorMessage = (error: unknown): string => (error instanceof Error ? error.message : String(error));

async function putJson(key: string, value: unknown): Promise<void> {
  await put(key, JSON.stringify(value), { access: "public", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json" });
}

/** Writes the item file and the card file of `stored` (only the ones asked for), then drops the readers' cache of the item. */
async function writeEnglish(stored: StoredEnglishItem, cardHashOfSource: string, write = { item: true, card: true }): Promise<void> {
  if (write.item) await putJson(itemKey(stored.id, stored.sourceHash), stored);
  if (write.card) await putJson(cardKey(stored.id, cardHashOfSource), toStoredCard(stored, cardHashOfSource));
  // Expired at once: a reader that cached "no English yet" must show the new translation on the very next visit.
  revalidateTag(englishTag(stored.id), { expire: 0 });
  // The English sitemaps list this item from now on; nobody waits on them, so they refresh in the background.
  revalidateTag(TAGS.englishSitemaps, "max");
}

/** Title, excerpt and body of `source` in English: every text goes to the translator, the markup is kept as it was. */
async function translateSource(source: TranslationSource): Promise<{ english: EnglishText; texts: number; chars: number }> {
  const { template, texts } = toSegments(source.html);
  const [title, excerpt, ...body] = await translateTexts([source.title, source.excerpt, ...texts]);
  return {
    english: { title: title.trim(), excerpt: excerpt.trim(), content: stripActiveContent(fromSegments(template, body)) },
    texts: texts.length + 2,
    chars: [source.title, source.excerpt, ...texts].reduce((sum, text) => sum + text.length, 0),
  };
}

/** The Hindi text of `item`, its hashes, and which of its two English files are already stored. */
async function readStored(item: FullPost, type: ItemType) {
  const source = translationSource(item, type);
  const hash = sourceHash(source);
  const cardHashOfSource = cardHash(source);
  const [haveItem, haveCard] = await Promise.all([
    fetchStored(itemKey(item.id, hash), parseStoredItem),
    fetchStored(cardKey(item.id, cardHashOfSource), parseStoredCard),
  ]);
  return { source, hash, cardHashOfSource, haveItem, haveCard };
}

/** True when the English files of `item`'s current Hindi text (the item and its card) are both stored. */
export async function hasEnglish(item: FullPost, type: ItemType): Promise<boolean> {
  const { haveItem, haveCard } = await readStored(item, type);
  return haveItem !== null && haveCard !== null;
}

/**
 * Whether a stored translation is worth making again: the model made it before the current name list
 * (lib/name-glossary.ts), and its Hindi text has a name in that list. An imported translation never is.
 */
function isOutdated(stored: StoredEnglishItem, source: TranslationSource): boolean {
  if (stored.engine === IMPORT_ENGINE || stored.engine === TRANSLATION_ENGINE) return false;
  return hasKnownName([source.title, source.excerpt, source.html].join("\n"));
}

/**
 * Translates `item` unless its current Hindi text already has both files; stores what is missing. With `redo`, an
 * outdated translation (see isOutdated) is made again and both files are replaced. Throws on any failure.
 */
async function translateAndStore(item: FullPost, type: ItemType, redo: boolean): Promise<"translated" | "unchanged"> {
  const { source, hash, cardHashOfSource, haveItem, haveCard } = await readStored(item, type);
  const replace = redo && haveItem !== null && isOutdated(haveItem, source);
  if (haveItem && haveCard && !replace) return "unchanged";

  let stored = replace ? null : haveItem;
  if (!stored) {
    const { english, texts, chars } = await translateSource(source);
    stored = toStoredItem(item, type, hash, { ...english, engine: TRANSLATION_ENGINE });
    console.log(`[beyond-zasya] translated ${type} ${item.slug} (id ${item.id}): ${texts} texts, ${chars} chars`);
  }
  await writeEnglish(stored, cardHashOfSource, { item: !haveItem || replace, card: !haveCard || replace });
  return "translated";
}

/** Runs `job`, turning a missing setting or a failure into an outcome (and one log line) instead of a throw. */
async function guarded(label: string, needs: readonly string[], job: () => Promise<EnglishOutcome>): Promise<EnglishOutcome> {
  const missing = missingEnv(needs);
  if (missing.length > 0) {
    console.log(`[beyond-zasya] english ${label} skipped: ${missing.join(", ")} not set`);
    return { status: "skipped", missing };
  }
  try {
    return await job();
  } catch (error) {
    console.error(`[beyond-zasya] english ${label} failed:`, errorMessage(error));
    return { status: "failed", error: errorMessage(error) };
  }
}

/** Translates the item with this slug, read from WordPress as it is now (`redo`: see translateAndStore). Never throws. */
export function translateBySlug(type: ItemType, slug: string, redo = false): Promise<EnglishOutcome> {
  return guarded(`translation of ${type} ${slug}`, TRANSLATE_ENV, async () => {
    const item = await fetchItemBySlug(type, slug);
    return item ? { status: await translateAndStore(item, type, redo) } : { status: "missing" };
  });
}

/** The job behind the publish webhook: translate the item WordPress just saved. Never throws. */
export function translateSaved(event: SaveEvent): Promise<EnglishOutcome> {
  return translateBySlug(itemTypeOf(event.type), event.slug);
}

/**
 * Stores a translation made elsewhere. Refused ("changed") when the Hindi text is no longer the one it was made from,
 * so an old translation can't land on newer text. The content is cleaned like a translation of our own. Never throws.
 */
export function importTranslation(input: ImportedTranslation): Promise<EnglishOutcome> {
  return guarded(`import of ${input.type} ${input.slug}`, STORE_ENV, async () => {
    const item = await fetchItemBySlug(input.type, input.slug);
    if (!item) return { status: "missing" };
    const source = translationSource(item, input.type);
    const hash = sourceHash(source);
    if (hash !== input.sourceHash) return { status: "changed" };
    const stored = toStoredItem(item, input.type, hash, {
      title: input.title.trim(),
      excerpt: input.excerpt.trim(),
      content: stripActiveContent(input.content),
      engine: IMPORT_ENGINE,
    });
    await writeEnglish(stored, cardHash(source));
    console.log(`[beyond-zasya] imported ${input.type} ${item.slug} (id ${item.id})`);
    return { status: "imported" };
  });
}
