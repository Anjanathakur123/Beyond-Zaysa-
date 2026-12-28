import type { Lang } from "./english-path.ts";

/** A Devanagari letter: Hindi text. */
const DEVANAGARI = /[\u0900-\u097F]/;

/** Whether `text` has any Hindi (Devanagari) letter. */
export function hasDevanagari(text: string): boolean {
  return DEVANAGARI.test(text);
}

/**
 * The `lang` attribute of a piece of text on a page in `lang`: "hi" for text that is still Hindi on an English page (a
 * WordPress title or card that has no English yet), nothing otherwise, so the page's own language applies. Plain
 * module, so node:test can load it.
 */
export function hindiLang(text: string, lang: Lang): "hi" | undefined {
  return lang === "en" && hasDevanagari(text) ? "hi" : undefined;
}
