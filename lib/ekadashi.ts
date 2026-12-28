import type { HinduMonth, Paksha } from "./panchang-words.ts";

/**
 * The 24 Ekadashis of the year in Hindu calendar order (purnimanta months, as North Indian panchangs count
 * them): Margashirsha Krishna (Utpanna) to Kartik Shukla (Dev Uthani). Keyed by the WordPress slug, which is
 * also the katha slug the Smriti panchang API returns. Months and pakshas are keys; their names are in lib/panchang-words.ts.
 */
const ORDER: [slug: string, month: HinduMonth, paksha: Paksha][] = [
  ["utpanna-ekadashi", "margashirsha", "krishna"],
  ["mokshada-ekadashi", "margashirsha", "shukla"],
  ["saphala-ekadashi", "pausha", "krishna"],
  ["pausha-putrada-ekadashi", "pausha", "shukla"],
  ["shattila-ekadashi", "magha", "krishna"],
  ["jaya-ekadashi", "magha", "shukla"],
  ["vijaya-ekadashi", "phalguna", "krishna"],
  ["amalaki-ekadashi", "phalguna", "shukla"],
  ["papmochani-ekadashi", "chaitra", "krishna"],
  ["kamada-ekadashi", "chaitra", "shukla"],
  ["varuthini-ekadashi", "vaishakha", "krishna"],
  ["mohini-ekadashi", "vaishakha", "shukla"],
  ["apra-ekadashi", "jyeshtha", "krishna"],
  ["nirjala-ekadashi", "jyeshtha", "shukla"],
  ["yogini-ekadashi", "ashadha", "krishna"],
  ["devshayani-ekadashi", "ashadha", "shukla"],
  ["kamika-ekadashi", "shravana", "krishna"],
  ["shravan-putrada-ekadashi", "shravana", "shukla"],
  ["aja-ekadashi", "bhadrapada", "krishna"],
  ["parivartini-ekadashi", "bhadrapada", "shukla"],
  ["indira-ekadashi", "ashwin", "krishna"],
  ["papankusha-ekadashi", "ashwin", "shukla"],
  ["rama-ekadashi", "kartik", "krishna"],
  ["dev-uthani-ekadashi", "kartik", "shukla"],
];

const INDEX = new Map(ORDER.map(([slug, month, paksha], i) => [slug, { order: i, month, paksha }]));

/** Month and paksha of an Ekadashi katha, or undefined for a slug outside the 24. */
export function ekadashiInfo(slug: string): { order: number; month: HinduMonth; paksha: Paksha } | undefined {
  return INDEX.get(slug);
}

/** Items in calendar order; ones outside the 24 keep their order at the end. */
export function inCalendarOrder<T extends { slug: string }>(items: T[]): T[] {
  const rank = (t: T) => INDEX.get(t.slug)?.order ?? ORDER.length;
  return items
    .map((t, i) => ({ t, i }))
    .sort((a, b) => rank(a.t) - rank(b.t) || a.i - b.i)
    .map(({ t }) => t);
}
