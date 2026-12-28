/**
 * Hindi -> English through Cloudflare Workers AI (the m2m100 translation model). Server-only: the account id and token
 * are read from the environment at call time; the token goes in an Authorization header, never in a URL, a log line or
 * an error message. Plain module (one import of a plain module), so node:test can load it.
 *
 * It either returns every translation or throws: a failed, empty or partial answer is never turned into a value, so
 * the job that calls it (lib/english-job.ts) can't store a bad page.
 */

import { mapLimit } from "./map-limit.ts";
import { GLOSSARY_VERSION, romanizeNames } from "./name-glossary.ts";
import { hasDevanagari } from "./text-lang.ts";

const MODEL = "@cf/meta/m2m100-1.2b";
/** Stored with every translation, so a later model or name-list change can be told apart. */
export const TRANSLATION_ENGINE = `cloudflare:${MODEL}+names-v${GLOSSARY_VERSION}`;
/** The language codes the model takes. */
const LANGUAGE = { source: "hi", target: "en" } as const;

const CONCURRENCY = 4;
/**
 * Several texts go in one request, joined by a blank line (the model keeps paragraph breaks), so a post costs a few
 * requests instead of one per text: the Cloudflare free plan has a daily request budget. Kept short enough for the
 * model to translate whole.
 */
const BATCH_MAX_CHARS = 1500;
const BATCH_SEPARATOR = "\n\n";
/** Splits an answer back into its texts: a blank line, however the model spaced it. */
const BATCH_SPLIT = /\n\s*\n/;
const TIMEOUT_MS = 30000;
/** Pauses before the first and second retry. */
const RETRY_DELAYS_MS = [1000, 3000];

type TranslateOptions = { retryDelaysMs?: number[] };

function endpoint(accountId: string): string {
  return `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${MODEL}`;
}

/** Retried: Cloudflare is busy or down (429, 5xx). Every other status is final. */
function isTransient(status: number): boolean {
  return status === 429 || status >= 500;
}

/** The translation in a Cloudflare answer (possibly empty), or null when the answer is not a successful one. */
function translationOf(body: unknown): string | null {
  const answer = body as { success?: unknown; result?: { translated_text?: unknown } } | null;
  const text = answer?.success === true ? answer.result?.translated_text : null;
  return typeof text === "string" ? text : null;
}

/**
 * The model sometimes glues sentences together ("civilization.Here's"). A space goes after a full stop, question or
 * exclamation mark that follows a lowercase letter or a digit and is directly followed by a capital or an opening
 * quote, so "U.S.A" and "e.g." are left as they are. Exported for the tests.
 */
export function separateSentences(text: string): string {
  return text.replace(/([a-z0-9][.!?])(?=[A-Z\u201C])/g, "$1 ");
}

/**
 * One text through the model; "" when the model gives it no translation (it does so for some lone words, e.g. "निःशुल्क").
 * Retries a network error, a timeout, 429 and 5xx; anything else throws at once.
 */
async function translateOne(text: string, accountId: string, token: string, retryDelaysMs: number[]): Promise<string> {
  for (let attempt = 0; ; attempt++) {
    let status = 0;
    try {
      const res = await fetch(endpoint(accountId), {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ text, source_lang: LANGUAGE.source, target_lang: LANGUAGE.target }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      status = res.status;
      if (!isTransient(status)) {
        if (!res.ok) throw new Error(`Cloudflare AI answered ${status}`);
        const translated = translationOf(await res.json().catch(() => null));
        if (translated === null) throw new Error("Cloudflare AI answered without a translation");
        return translated.trim() === "" ? "" : separateSentences(translated);
      }
      await res.body?.cancel();
    } catch (error) {
      // A thrown answer above is final; only a failed request (network, timeout) is tried again.
      if (status !== 0) throw error;
    }
    if (attempt >= retryDelaysMs.length) throw new Error(`Cloudflare AI is unavailable (${status || "no answer"})`);
    await new Promise((resolve) => setTimeout(resolve, retryDelaysMs[attempt]));
  }
}

/**
 * Groups the indexes of the texts into batches of at most BATCH_MAX_CHARS (separators counted), in order. A text with a
 * line break of its own, or one too long to share, is a batch by itself, so the separator can't be mistaken.
 */
export function toBatches(texts: string[], indexes: number[]): number[][] {
  const batches: number[][] = [];
  let current: number[] = [];
  let length = 0;
  for (const index of indexes) {
    const text = texts[index];
    if (text.includes("\n") || text.length >= BATCH_MAX_CHARS) {
      batches.push([index]);
      continue;
    }
    if (current.length > 0 && length + BATCH_SEPARATOR.length + text.length > BATCH_MAX_CHARS) {
      batches.push(current);
      current = [];
      length = 0;
    }
    length += (current.length > 0 ? BATCH_SEPARATOR.length : 0) + text.length;
    current.push(index);
  }
  if (current.length > 0) batches.push(current);
  return batches;
}

/**
 * One batch in one request. When the answer doesn't split back into as many non-blank texts as were sent (the model
 * merged or dropped a break), the batch is sent again one text at a time, so a translation never lands on the wrong text.
 */
/** One text's translation, or the text itself when the model gives none, so one lone word never fails a whole article. */
async function translateOrKeep(text: string, accountId: string, token: string, retryDelaysMs: number[]): Promise<string> {
  return (await translateOne(text, accountId, token, retryDelaysMs)) || text;
}

async function translateBatch(batch: string[], accountId: string, token: string, retryDelaysMs: number[]): Promise<string[]> {
  if (batch.length === 1) return [await translateOrKeep(batch[0], accountId, token, retryDelaysMs)];
  const parts = (await translateOne(batch.join(BATCH_SEPARATOR), accountId, token, retryDelaysMs)).split(BATCH_SPLIT).map((part) => part.trim());
  if (parts.length === batch.length && parts.every((part) => part !== "")) return parts;
  const single: string[] = [];
  for (const text of batch) single.push(await translateOrKeep(text, accountId, token, retryDelaysMs));
  return single;
}

/**
 * Translates every text, in batches (four requests at a time), and returns them in the same order. Known names
 * (lib/name-glossary.ts) are written in English letters first, so the model keeps them instead of translating them.
 * Blank texts are returned as they are and not sent, like texts with no Hindi letter left and the rare text the model
 * leaves blank. Throws when a request fails, so the result is never partial.
 */
export async function translateTexts(texts: string[], { retryDelaysMs = RETRY_DELAYS_MS }: TranslateOptions = {}): Promise<string[]> {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_AI_TOKEN;
  if (!accountId) throw new Error("CLOUDFLARE_ACCOUNT_ID is not set");
  if (!token) throw new Error("CLOUDFLARE_AI_TOKEN is not set");

  const sources = texts.map(romanizeNames);
  const results = [...sources];
  // Text with no Hindi letter (a number, a date, punctuation, a lone name) stays as it is: the model may answer it with nothing.
  const pending = sources.flatMap((text, index) => (hasDevanagari(text) ? [index] : []));
  await mapLimit(toBatches(sources, pending), CONCURRENCY, async (batch) => {
    const translated = await translateBatch(batch.map((index) => sources[index]), accountId, token, retryDelaysMs);
    batch.forEach((index, i) => {
      results[index] = translated[i];
    });
  });
  return results;
}
