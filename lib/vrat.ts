import { getVratPage } from "@/lib/wordpress";
import type { Post } from "@/lib/wordpress";
import { VRAT_ROUTES } from "@/lib/routes";
import type { VratRoute } from "@/lib/routes";
import { safe } from "@/lib/safe";

/** Hub order of the vrat categories. */
export const VRAT_HUB_ORDER = [
  "weekly-vrat-katha",
  "masik-vrat-katha",
  "special-festivals-vrat-katha",
  "navratri-vrat-katha",
  "amavasya-vrat-katha",
  "special-sadhana-vrat-katha",
] as const;

/** Hub card name, short link label ("सभी {short} कथाएँ"). */
export const VRAT_HUB_LABELS: Record<string, { name: string; short: string }> = {
  "weekly-vrat-katha": { name: "साप्ताहिक व्रत कथाएँ", short: "साप्ताहिक" },
  "masik-vrat-katha": { name: "मासिक व्रत कथाएँ", short: "मासिक" },
  "special-festivals-vrat-katha": { name: "विशेष पर्वों पर व्रत कथाएँ", short: "पर्व" },
  "navratri-vrat-katha": { name: "नवरात्रि की दैनिक कथाएँ", short: "नवरात्रि" },
  "amavasya-vrat-katha": { name: "अमावस्या व्रत कथाएँ", short: "अमावस्या" },
  "special-sadhana-vrat-katha": { name: "विशेष साधना व्रत कथाएँ", short: "साधना" },
};

/** Sibling-tab order and short tab labels on the category pages. */
export const VRAT_TAB_ORDER = [
  ["weekly-vrat-katha", "साप्ताहिक"],
  ["masik-vrat-katha", "मासिक"],
  ["amavasya-vrat-katha", "अमावस्या"],
  ["special-festivals-vrat-katha", "विशेष पर्व"],
  ["navratri-vrat-katha", "नवरात्रि"],
  ["special-sadhana-vrat-katha", "विशेष साधना"],
] as const;

/** Weekdays Sunday-first with the deity of the day; `match` are the title spellings that identify it. */
export const VRAT_WEEKDAYS = [
  { day: "रविवार", deity: "सूर्य देव", match: ["रविवार"] },
  { day: "सोमवार", deity: "भगवान शिव", match: ["सोमवार"] },
  { day: "मंगलवार", deity: "हनुमान जी", match: ["मंगलवार"] },
  { day: "बुधवार", deity: "बुध देव", match: ["बुधवार"] },
  { day: "गुरुवार", deity: "बृहस्पति देव", match: ["गुरुवार", "बृहस्पति"] },
  { day: "शुक्रवार", deity: "संतोषी माता", match: ["शुक्रवार"] },
  { day: "शनिवार", deity: "शनि देव", match: ["शनिवार", "शनिदेव"] },
] as const;

export type VratCategoryData = { route: VratRoute; posts: Post[]; total: number };

/** Every vrat katha per category (WordPress caps a page at 100). Calls are cached inside lib/wordpress. */
export async function getAllVratKathas(): Promise<VratCategoryData[]> {
  const routes = VRAT_HUB_ORDER.map((p) => VRAT_ROUTES[p]);
  return Promise.all(
    routes.map(async (route) => {
      const page = await safe(getVratPage(route.id, 1, 100), null);
      return { route, posts: page?.posts ?? [], total: page?.total ?? 0 };
    }),
  );
}

/** WordPress titles sometimes carry the site name ("... | Beyond Zasya" / "| BeyondZasya"). */
export const cleanVratTitle = (t: string) => t.replace(/\s*\|\s*Beyond\s*Zasya\s*$/i, "").trim();
