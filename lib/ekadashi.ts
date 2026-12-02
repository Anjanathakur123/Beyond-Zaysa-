/**
 * The 24 Ekadashis of the year in Hindu calendar order (purnimanta months, as North Indian panchangs count
 * them): Margashirsha Krishna (Utpanna) to Kartik Shukla (Dev Uthani). Keyed by the WordPress slug, which is
 * also the katha slug the Smriti panchang API returns.
 */
export type Paksha = "कृष्ण" | "शुक्ल";

const ORDER: [slug: string, month: string, paksha: Paksha][] = [
  ["utpanna-ekadashi", "मार्गशीर्ष", "कृष्ण"],
  ["mokshada-ekadashi", "मार्गशीर्ष", "शुक्ल"],
  ["saphala-ekadashi", "पौष", "कृष्ण"],
  ["pausha-putrada-ekadashi", "पौष", "शुक्ल"],
  ["shattila-ekadashi", "माघ", "कृष्ण"],
  ["jaya-ekadashi", "माघ", "शुक्ल"],
  ["vijaya-ekadashi", "फाल्गुन", "कृष्ण"],
  ["amalaki-ekadashi", "फाल्गुन", "शुक्ल"],
  ["papmochani-ekadashi", "चैत्र", "कृष्ण"],
  ["kamada-ekadashi", "चैत्र", "शुक्ल"],
  ["varuthini-ekadashi", "वैशाख", "कृष्ण"],
  ["mohini-ekadashi", "वैशाख", "शुक्ल"],
  ["apra-ekadashi", "ज्येष्ठ", "कृष्ण"],
  ["nirjala-ekadashi", "ज्येष्ठ", "शुक्ल"],
  ["yogini-ekadashi", "आषाढ़", "कृष्ण"],
  ["devshayani-ekadashi", "आषाढ़", "शुक्ल"],
  ["kamika-ekadashi", "श्रावण", "कृष्ण"],
  ["shravan-putrada-ekadashi", "श्रावण", "शुक्ल"],
  ["aja-ekadashi", "भाद्रपद", "कृष्ण"],
  ["parivartini-ekadashi", "भाद्रपद", "शुक्ल"],
  ["indira-ekadashi", "आश्विन", "कृष्ण"],
  ["papankusha-ekadashi", "आश्विन", "शुक्ल"],
  ["rama-ekadashi", "कार्तिक", "कृष्ण"],
  ["dev-uthani-ekadashi", "कार्तिक", "शुक्ल"],
];

const INDEX = new Map(ORDER.map(([slug, month, paksha], i) => [slug, { order: i, month, paksha }]));

/** Month and paksha of an Ekadashi katha, or undefined for a slug outside the 24. */
export function ekadashiInfo(slug: string): { order: number; month: string; paksha: Paksha } | undefined {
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
