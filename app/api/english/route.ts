import { cardHash, sourceHash } from "@/lib/english-content";
import type { ImportedTranslation } from "@/lib/english-content";
import { TRANSLATE_ENV, errorMessage, hasEnglish, importTranslation, missingEnv, translateBySlug } from "@/lib/english-job";
import type { EnglishOutcome } from "@/lib/english-job";
import { parseEnglishRequest } from "@/lib/english-request";
import type { EnglishRequest } from "@/lib/english-request";
import { mapLimit } from "@/lib/map-limit";
import { translationSource } from "@/lib/post-body";
import { hasValidSecret } from "@/lib/revalidate";
import type { ItemType } from "@/lib/revalidate";
import { fetchItemBySlug, listItems } from "@/lib/wordpress";
import type { FullPost } from "@/lib/wordpress";

/** A `list` or a long article's `translate` can run for minutes. */
export const maxDuration = 300;

/** How many items are checked against the store at once. */
const CHECK_CONCURRENCY = 8;

type Entry = { type: ItemType; item: FullPost };

/**
 * Seeding and repair of the English versions (scripts/english-seed.mjs is its client). Same secret as the publish
 * webhook. One POST, one `action`:
 *  list      every item with whether its current Hindi text has English
 *  source    one item's Hindi text and hashes, for a translation made elsewhere
 *  import    store a translation made elsewhere (refused with 409 when the Hindi text changed since)
 *  translate translate one item, read from WordPress as it is now ("unchanged" when its English is current); with
 *            `redo: true`, also make again a translation done before the current name list (lib/name-glossary.ts)
 */
export async function POST(request: Request) {
  if (!hasValidSecret(request.headers.get("authorization"))) {
    return Response.json({ ok: false }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "invalid JSON" }, { status: 400 });
  }
  const parsed = parseEnglishRequest(body);
  if (!parsed) return Response.json({ ok: false, error: "invalid request" }, { status: 400 });

  try {
    return await handle(parsed);
  } catch (error) {
    const message = errorMessage(error);
    console.error("[beyond-zasya] english endpoint failed:", message);
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}

function handle(request: EnglishRequest): Promise<Response> | Response {
  switch (request.action) {
    case "list":
      return list();
    case "source":
      return source(request.type, request.slug);
    case "import":
      return importOne(request.translation);
    case "translate":
      return translate(request.type, request.slug, request.redo);
  }
}

/** A 503 naming the settings that are missing (never their values), or null when all are set. */
function notConfigured(names: readonly string[]): Response | null {
  const missing = missingEnv(names);
  return missing.length > 0 ? Response.json({ ok: false, error: "not configured", missing }, { status: 503 }) : null;
}

/** Each entry with whether it has English, checked a few at a time. */
async function withEnglishFlags(entries: Entry[]): Promise<(Entry & { hasEnglish: boolean })[]> {
  const flags: boolean[] = [];
  await mapLimit(entries, CHECK_CONCURRENCY, async ({ item, type }, i) => {
    flags[i] = await hasEnglish(item, type);
  });
  return entries.map((entry, i) => ({ ...entry, hasEnglish: flags[i] }));
}

async function list(): Promise<Response> {
  const refused = notConfigured(["ENGLISH_BLOB_BASE_URL"]);
  if (refused) return refused;
  const entries = await withEnglishFlags(await listItems());
  return Response.json({ ok: true, items: entries.map(({ item, type, hasEnglish }) => ({ id: item.id, type, slug: item.slug, hasEnglish })) });
}

async function source(type: ItemType, slug: string): Promise<Response> {
  const item = await fetchItemBySlug(type, slug);
  if (!item) return Response.json({ ok: false, error: "no such item" }, { status: 404 });
  const text = translationSource(item, type);
  return Response.json({ ok: true, id: item.id, type, slug: item.slug, ...text, sourceHash: sourceHash(text), cardHash: cardHash(text) });
}

const OUTCOME_STATUS: Record<EnglishOutcome["status"], number> = {
  translated: 200,
  unchanged: 200,
  imported: 200,
  missing: 404,
  changed: 409,
  skipped: 503,
  failed: 502,
};

async function importOne(translation: ImportedTranslation): Promise<Response> {
  const outcome = await importTranslation(translation);
  return Response.json({ ok: outcome.status === "imported", ...outcome }, { status: OUTCOME_STATUS[outcome.status] });
}

async function translate(type: ItemType, slug: string, redo: boolean): Promise<Response> {
  const refused = notConfigured(TRANSLATE_ENV);
  if (refused) return refused;
  const outcome = await translateBySlug(type, slug, redo);
  return Response.json({ ok: outcome.status !== "failed", ...outcome }, { status: OUTCOME_STATUS[outcome.status] });
}
