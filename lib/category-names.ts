import type { Lang } from "./english-path.ts";

/**
 * What a category is called, per language and category slug. `label` is the short name on an article card's category
 * pill and the filter chips; `title` is the category's own name where it differs: page heading, breadcrumb, the
 * sub-category tabs and hub cards (e.g. Hindi legends is "लेजेंड्स" on a card, "पौराणिक महानायक" on its own page).
 * WordPress names are English and the design names some categories differently, so the names live here.
 */
type CategoryName = { label: string; title?: string };

export const CATEGORY_NAME: Record<Lang, Record<string, CategoryName>> = {
  hi: {
    mythology: { label: "माइथोलॉजी", title: "हिंदू माइथोलॉजी" },
    heritage: { label: "हैरिटेज" },
    culture: { label: "कल्चर" },
    temples: { label: "मंदिर" },
    stories: { label: "कहानियाँ" },
    gods: { label: "हिंदू देवी-देवता" },
    "sacred-sites": { label: "पवित्र स्थल" },
    legends: { label: "लेजेंड्स", title: "पौराणिक महानायक" },
    books: { label: "पुस्तकें" },
    festivals: { label: "त्योहार" },
    symbols: { label: "प्रतीक" },
    rituals: { label: "रीति-रिवाज" },
    news: { label: "न्यूज़" },
  },
  en: {
    mythology: { label: "Mythology", title: "Hindu Mythology" },
    heritage: { label: "Heritage" },
    culture: { label: "Culture" },
    temples: { label: "Temples" },
    stories: { label: "Stories" },
    gods: { label: "Hindu Gods" },
    "sacred-sites": { label: "Sacred Sites" },
    legends: { label: "Legends" },
    books: { label: "Books" },
    festivals: { label: "Festivals" },
    symbols: { label: "Symbols" },
    rituals: { label: "Rituals" },
    news: { label: "News" },
  },
};

/**
 * The name of a category in `lang`: the short label by default, the page-heading `title` with `usage: "title"`. A slug
 * the table doesn't know keeps `fallback` (the WordPress name).
 */
export function categoryName(slug: string, lang: Lang, fallback: string, usage: "label" | "title" = "label"): string {
  const name = CATEGORY_NAME[lang][slug];
  if (!name) return fallback;
  return usage === "title" ? (name.title ?? name.label) : name.label;
}

/** Display order of the three sub-categories per pillar. */
export const CHILD_ORDER: Record<string, string[]> = {
  "hindu-mythology": ["hindu-mythology/temples", "hindu-mythology/stories", "hindu-mythology/gods"],
  heritage: ["heritage/sacred-sites", "heritage/legends", "heritage/books"],
  culture: ["culture/festivals", "culture/symbols", "culture/rituals"],
};
