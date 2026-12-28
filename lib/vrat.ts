import { cardsFor } from "@/lib/english-cards";
import { localHref, type Lang } from "@/lib/english-path";
import { getAllVratForSearch, getVratByIds, getVratPage } from "@/lib/wordpress";
import type { Post } from "@/lib/wordpress";
import { toSitePath, VRAT_ROUTES } from "@/lib/routes";
import type { VratRoute } from "@/lib/routes";
import { safe, safeResult } from "@/lib/safe";
import type { Result } from "@/lib/safe";
import { VRAT_HUB_ORDER, VRAT_WEEKDAY_COPY, weekdayIndex } from "@/lib/vrat-copy";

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

/**
 * Every vrat katha on the site (not just the hub categories) as search entries in `lang` (English titles and excerpts
 * where a katha has them); `ok: false` if WordPress is down.
 */
export async function getVratSearchEntries(lang: Lang): Promise<Result<VratSearchEntry[]>> {
  const res = await safeResult(getAllVratForSearch());
  if (!res.ok) return res;
  const shown = await cardsFor(res.data, lang);
  const seen = new Set<string>();
  const entries: VratSearchEntry[] = [];
  for (const [i, p] of res.data.entries()) {
    const href = toSitePath(p.link);
    const slug = new URL(p.link).pathname.split("/").filter(Boolean).pop() ?? "";
    // The "/vrat-katha/" placeholder post is the hub itself, not a katha.
    if (slug === "vrat-katha" || seen.has(href)) continue;
    seen.add(href);
    // The weekday is read from the Hindi title; the shown title and excerpt are the page language's.
    const hindiTitle = cleanVratTitle(p.title);
    const day = weekdayIndex(hindiTitle);
    entries.push({
      title: cleanVratTitle(shown[i].title),
      href: localHref(href, lang),
      slug: slug.replace(/-/g, " "),
      deity: day >= 0 ? VRAT_WEEKDAY_COPY[lang][day].deity : "",
      excerpt: shown[i].excerpt.slice(0, 300),
    });
  }
  return { ok: true, data: entries };
}
