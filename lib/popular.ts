import { getTopPages } from "./analytics";
import { getCategoryRoute } from "./routes";
import { getPostsBySlugs } from "./wordpress";
import type { Post } from "./wordpress";
import { safe } from "./safe";

/** "सबसे ज़्यादा पढ़ा गया" ranks posts by Google Analytics views over this many days. */
export const MOST_READ_DAYS = 90;

/**
 * Hand-picked fallback for "सबसे ज़्यादा पढ़ा गया", used when Google Analytics is not configured or fails
 * (and to fill any gap when GA has fewer qualifying posts than needed).
 */
export const MOST_READ_SLUGS = [
  "jawala-ji-temple",
  "bijli-mahadev-ropeway",
  "mahashivratri-2026",
  "churdhar-temple",
  "kamrunag-mandir",
  "golok-dham-kaisa-hai",
];

/** WordPress posts live at /<category>/<slug>/; anything else (home, archives, /videos, ...) is not a post. */
function postSlug(path: string): string | null {
  const parts = path.split(/[?#]/)[0].split("/").filter(Boolean);
  if (parts.length !== 2) return null;
  let decoded: string[];
  try {
    decoded = parts.map(decodeURIComponent);
  } catch {
    return null;
  }
  if (decoded[0] === "vrat-katha" || getCategoryRoute(decoded.join("/"))) return null;
  return decoded[1].toLowerCase();
}

/** Some WordPress titles carry the site name ("… | Beyond Zasya"); lists never show it. */
const cleanTitle = (p: Post): Post => ({ ...p, title: p.title.replace(/\s*\|\s*Beyond\s*Zasya\s*$/i, "") });

/**
 * Up to `count` most read posts: Google Analytics ranking first, then the hand-picked list to fill any gap.
 * Never throws; may return fewer than `count` posts.
 */
export async function getMostReadPosts(count: number): Promise<Post[]> {
  const pages = await safe(getTopPages(MOST_READ_DAYS), []);
  const ranked = [...new Set(pages.map((p) => postSlug(p.path)).filter((s): s is string => Boolean(s)))];
  // Ask for a few extra: some paths may be pages or deleted posts that WordPress won't return.
  const fromGa = ranked.length > 0 ? await safe(getPostsBySlugs(ranked.slice(0, Math.min(100, count * 3))), []) : [];
  const posts = fromGa.slice(0, count);
  if (posts.length < count) {
    const seen = new Set(posts.map((p) => p.id));
    const curated = await safe(getPostsBySlugs(MOST_READ_SLUGS), []);
    posts.push(...curated.filter((p) => !seen.has(p.id)).slice(0, count - posts.length));
  }
  return posts.map(cleanTitle);
}
