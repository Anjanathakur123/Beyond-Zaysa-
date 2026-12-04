import { getAllVratForSearch, getVratByIds, getVratPage } from "@/lib/wordpress";
import type { Post } from "@/lib/wordpress";
import { toSitePath, VRAT_ROUTES } from "@/lib/routes";
import type { VratRoute } from "@/lib/routes";
import { safe, safeResult } from "@/lib/safe";
import type { Result } from "@/lib/safe";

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

/** `failed`: the category fetch failed (posts is empty), as opposed to a category that really has no kathas. */
export type VratCategoryData = { route: VratRoute; posts: Post[]; total: number; failed: boolean };

/** Vrat kathas that have no WordPress category (so the category query misses them), by category path. */
const VRAT_EXTRA_IDS: Record<string, number[]> = {
  // "रविवार व्रत कथा" (ravivar-vratkatha) is published without a category.
  "weekly-vrat-katha": [16813],
};

/** A category's kathas (WordPress caps a page at 100) plus its known uncategorized extras. Null if the category fetch fails. */
export async function getVratCategoryPosts(route: VratRoute): Promise<{ posts: Post[]; total: number } | null> {
  const [page, extras] = await Promise.all([
    safe(getVratPage(route.id, 1, 100), null),
    safe(getVratByIds(VRAT_EXTRA_IDS[route.path] ?? []), [] as Post[]),
  ]);
  if (!page) return null;
  const seen = new Set(page.posts.map((p) => p.id));
  const added = extras.filter((p) => !seen.has(p.id));
  return { posts: [...page.posts, ...added], total: page.total + added.length };
}

/** Every vrat katha per category. Calls are cached inside lib/wordpress. */
export async function getAllVratKathas(): Promise<VratCategoryData[]> {
  const routes = VRAT_HUB_ORDER.map((p) => VRAT_ROUTES[p]);
  return Promise.all(
    routes.map(async (route) => {
      const page = await getVratCategoryPosts(route);
      return { route, posts: page?.posts ?? [], total: page?.total ?? 0, failed: page === null };
    }),
  );
}

/** WordPress titles sometimes carry the site name ("... | Beyond Zasya" / "| BeyondZasya"), zero-width characters or doubled spaces. */
export const cleanVratTitle = (t: string) =>
  t
    .replace(/[​-‍⁠﻿]/g, "")
    .replace(/\s*\|\s*Beyond\s*Zasya\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim();

/** One entry of the vrat search: what is shown plus extra text that may match (slug, deity, excerpt). */
export type VratSearchEntry = { title: string; href: string; slug: string; deity: string; excerpt: string };

/** Every vrat katha on the site (not just the hub categories) as search entries; `ok: false` if WordPress is down. */
export async function getVratSearchEntries(): Promise<Result<VratSearchEntry[]>> {
  const res = await safeResult(getAllVratForSearch());
  if (!res.ok) return res;
  const posts = res.data;
  const seen = new Set<string>();
  const entries: VratSearchEntry[] = [];
  for (const p of posts) {
    const href = toSitePath(p.link);
    const slug = new URL(p.link).pathname.split("/").filter(Boolean).pop() ?? "";
    // The "/vrat-katha/" placeholder post is the hub itself, not a katha.
    if (slug === "vrat-katha" || seen.has(href)) continue;
    seen.add(href);
    const title = cleanVratTitle(p.title);
    const day = VRAT_WEEKDAYS.find((w) => w.match.some((m) => title.includes(m)));
    entries.push({ title, href, slug: slug.replace(/-/g, " "), deity: day?.deity ?? "", excerpt: p.excerpt.slice(0, 300) });
  }
  return { ok: true, data: entries };
}
