/**
 * Text folding shared by the client-side searches (vrat katha, videos) so that spelling variants still match:
 * - Devanagari: chandrabindu ँ ≈ anusvara ं, nukta dropped (ज़ ≈ ज), zero-width joiners/spaces removed.
 * - Latin (romanised Hindi): case-folded, w ≈ v, "h" dropped (shiv ≈ siv), doubled letters collapsed,
 *   ee ≈ i, oo ≈ u, ksh ≈ x — so "somwar" / "somvar", "ekadashi" / "ekadasi", "mahalakshmi" / "mahalaxmi" all meet.
 * - Punctuation and hyphens become spaces; runs of whitespace collapse.
 */
export function foldForSearch(input: string): string {
  return input
    .normalize("NFC")
    .toLowerCase()
    .replace(/[​-‍⁠﻿]/g, "")
    .replace(/ँ/g, "ं")
    .replace(/़/g, "")
    .replace(/ee/g, "i")
    .replace(/oo/g, "u")
    .replace(/w/g, "v")
    .replace(/h/g, "")
    .replace(/ks/g, "x")
    .replace(/([a-z])\1+/g, "$1")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
}

/** True when every word of the (already folded) query occurs in the (already folded) text. */
export function matchesAll(text: string, foldedQuery: string): boolean {
  if (!foldedQuery) return false;
  return foldedQuery.split(" ").every((w) => text.includes(w));
}
