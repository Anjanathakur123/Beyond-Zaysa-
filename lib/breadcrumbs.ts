/** The breadcrumb trails of articles and kathas, shared by the visible trail and the English JSON-LD (lib/json-ld.ts). */
import { ARTICLE_COPY } from "./article-copy";
import { categoryName } from "./category-names";
import { localHref, type Lang } from "./english-path";
import { CATEGORY_ROUTES, NEWS, routeBySlug, type VratRoute } from "./routes";
import { VRAT_COPY, VRAT_PAGE_COPY } from "./vrat-copy";
import type { FullPost } from "./wordpress";

/** A step of a trail: its words and its link, made for the page's language. */
export type Crumb = { label: string; href: string };

/** होम (Home in English), where every trail starts. */
export const homeCrumb = (lang: Lang): Crumb => ({ label: ARTICLE_COPY[lang].home, href: localHref("/", lang) });

/** होम / pillar / category (Home / … in English), from the post's primary category. */
export function postCrumbs(post: FullPost, lang: Lang): Crumb[] {
  const copy = ARTICLE_COPY[lang];
  const crumbs: Crumb[] = [homeCrumb(lang)];
  if (!post.category) return crumbs;
  if (post.category.slug === NEWS.slug) return [...crumbs, { label: copy.news, href: localHref("/news/", lang) }];
  const route = routeBySlug(post.category.slug);
  if (!route) return crumbs;
  const parent = route.parent ? CATEGORY_ROUTES[route.parent] : undefined;
  if (parent) crumbs.push({ label: categoryName(parent.slug, lang, parent.name, "title"), href: localHref(`/${parent.path}/`, lang) });
  crumbs.push({ label: categoryName(route.slug, lang, route.name, "title"), href: localHref(`/${route.path}/`, lang) });
  return crumbs;
}

/** Home / Vrat Katha, then the parent katha of a child katha, or else the katha's category. */
export function vratCrumbs({ route, parent }: { route?: VratRoute; parent?: Crumb | null }, lang: Lang): Crumb[] {
  const crumbs: Crumb[] = [homeCrumb(lang), { label: VRAT_PAGE_COPY[lang].hub.name, href: localHref("/vrat-katha/", lang) }];
  if (parent) return [...crumbs, parent];
  const names = route ? VRAT_COPY[lang][route.path] : undefined;
  if (route && names) crumbs.push({ label: names.heading, href: localHref(`/${route.path}/`, lang) });
  return crumbs;
}
