import { CATEGORY_ARCHIVE_HUBS, isCategoryArchivePath } from "./category-archives";
import { NEWS, RESERVED_ROOT, getCategoryRoute, getVratRoute, localPath } from "./routes";
import type { CategoryRoute, VratRoute } from "./routes";
import { getByPermalink, getPageBySlug, getPostBySlug, getVratBySlug } from "./wordpress";
import type { FullPost } from "./wordpress";
import type { ItemType } from "./revalidate";

export type Resolved =
  | { kind: "category"; route: CategoryRoute }
  | { kind: "news" }
  | { kind: "vratCategory"; route: VratRoute }
  | { kind: "post"; post: FullPost }
  | { kind: "vrat"; post: FullPost }
  | { kind: "page"; post: FullPost };

/** The kinds of resolved path that are WordPress items with a stored English version, and the store's name for each. */
export const ITEM_TYPE = { post: "posts", vrat: "vrat-katha", page: "pages" } as const satisfies Record<string, ItemType>;
export type ItemKind = keyof typeof ITEM_TYPE;
export type ResolvedItem = Extract<Resolved, { kind: ItemKind }>;

/** True for a post, vrat katha or page (an item with its own English version); false for an archive. */
export function isItem(resolved: Resolved): resolved is ResolvedItem {
  return Object.hasOwn(ITEM_TYPE, resolved.kind);
}

export function decode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

/**
 * A post or vrat katha whose custom WordPress permalink is this path even though its slug differs
 * (e.g. /gods/maa-baglamukhi-is-the-8th-mahavidya-goddess has slug "maa-baglamukhi-konsi-mahavidya-hai").
 */
async function byPermalink(parts: string[]): Promise<Resolved | null> {
  const hit = await getByPermalink(`/${parts.join("/")}`);
  if (!hit) return null;
  return hit.type === "posts" ? { kind: "post", post: hit.post } : { kind: "vrat", post: hit.post };
}

/**
 * One resolver for every dynamic path (the catch-all page app/[lang]/[...path], in both languages):
 *  1 segment  -> pillar archive | news archive | vrat katha | WP page | custom permalink | null
 *  2 segments -> sub-category archive (checked first) | post whose permalink matches | custom permalink | null
 *  3 segments -> child vrat katha (/vrat-katha/<parent>/<child>, e.g. the Ekadashis) | null
 *
 * null means WordPress answered and nothing matched -> notFound(). A throw means WordPress couldn't be reached (or
 * answered badly) and is left to app/[lang]/error.tsx: never catch here, or an outage would turn into a 404.
 */
export async function resolvePath(segments: string[]): Promise<Resolved | null> {
  const parts = segments.map(decode);
  // A WordPress category archive this app has a page for (next.config.ts): that page's content at the /category/ URL.
  if (isCategoryArchivePath(parts)) {
    const hub = CATEGORY_ARCHIVE_HUBS[parts.join("/")];
    return hub ? resolvePath(hub.split("/")) : null;
  }
  if (parts.length === 1) {
    const [slug] = parts;
    if (RESERVED_ROOT.has(slug)) return null;
    if (slug === NEWS.path) return { kind: "news" };
    const route = getCategoryRoute(slug);
    if (route) return { kind: "category", route };
    const vratRoute = getVratRoute(slug);
    if (vratRoute) return { kind: "vratCategory", route: vratRoute };
    const vrat = await getVratBySlug(slug);
    if (vrat) return { kind: "vrat", post: vrat };
    const page = await getPageBySlug(slug);
    if (page) return { kind: "page", post: page };
    return byPermalink(parts);
  }
  if (parts.length === 2) {
    if (parts[0] === "vrat-katha") {
      const vrat = await getVratBySlug(parts[1]);
      return vrat ? { kind: "vrat", post: vrat } : byPermalink(parts);
    }
    const route = getCategoryRoute(parts.join("/"));
    if (route) return { kind: "category", route };
    const post = await getPostBySlug(parts[1]);
    // Only serve the post at its real permalink (the category segment must match).
    if (post && decode(localPath(post.link)).toLowerCase() === `/${parts.join("/")}`.toLowerCase()) {
      return { kind: "post", post };
    }
    return byPermalink(parts);
  }
  if (parts.length === 3 && parts[0] === "vrat-katha") {
    // Child kathas: /vrat-katha/ekadashi-vrat-katha/<ekadashi>. Served only at their real permalink.
    const vrat = await getVratBySlug(parts[2]);
    if (vrat && decode(localPath(vrat.link)).toLowerCase() === `/${parts.join("/")}`.toLowerCase()) {
      return { kind: "vrat", post: vrat };
    }
    return byPermalink(parts);
  }
  return null;
}
