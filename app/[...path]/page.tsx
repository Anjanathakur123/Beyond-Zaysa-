import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CATEGORY_ARCHIVE_HUBS } from "@/lib/category-archives";
import { CATEGORY_COPY } from "@/lib/category-copy";
import {
  NEWS,
  RESERVED_ROOT,
  allCategoryRoutes,
  allVratRoutes,
  getCategoryRoute,
  getVratRoute,
  localPath,
} from "@/lib/routes";
import type { CategoryRoute, VratRoute } from "@/lib/routes";
import {
  getByPermalink,
  getPageBySlug,
  getPostBySlug,
  getAllLinks,
  getVratBySlug,
  stripTags,
} from "@/lib/wordpress";
import type { FullPost } from "@/lib/wordpress";
import { absoluteCanonical, seoMetadata, toPublicUrls, wpLink } from "@/lib/seo";
import { JsonLd } from "../_components/JsonLd";
import { VratView } from "../_components/VratView";
import { PostView } from "../_components/PostView";
import { ArticleBody } from "../_components/ArticleBody";
import { CategoryListing } from "../_components/CategoryListing";
import { SectionHub } from "../_components/SectionHub";
import { NewsArchive } from "../_components/NewsArchive";
import { VratArchive } from "../_components/VratArchive";
import { PageHero } from "../_components/PageHero";
import { Container } from "../_components/SectionHeading";
import { Newsletter } from "../_components/Newsletter";

/**
 * Every catch-all path depends on `params`: even which page renders (article, archive, vrat, 404) is decided from
 * the URL, so there's no URL-independent shell to show. Blocking here also keeps unknown paths a real HTTP 404
 * (notFound() inside a streamed Suspense boundary would answer 200), so resolve() and its notFound() stay here, above
 * every boundary. Only the list inside an archive page (category, news, vrat category, "और लेख") streams, behind a
 * list-shaped skeleton. Known paths are prerendered via generateStaticParams.
 */
export const instant = false;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

type Resolved =
  | { kind: "category"; route: CategoryRoute }
  | { kind: "news" }
  | { kind: "vratCategory"; route: VratRoute }
  | { kind: "post"; post: FullPost }
  | { kind: "vrat"; post: FullPost }
  | { kind: "page"; post: FullPost };

function decode(segment: string): string {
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
 * One resolver for every dynamic path:
 *  1 segment  -> pillar archive | news archive | vrat katha | WP page | custom permalink | null
 *  2 segments -> sub-category archive (checked first) | post whose permalink matches | custom permalink | null
 *  3 segments -> child vrat katha (/vrat-katha/<parent>/<child>, e.g. the Ekadashis) | null
 *
 * null means WordPress answered and nothing matched -> notFound(). A throw means WordPress couldn't be reached (or
 * answered badly) and is left to app/error.tsx: never catch here, or an outage would turn into a 404.
 */
async function resolve(segments: string[]): Promise<Resolved | null> {
  const parts = segments.map(decode);
  // A WordPress category archive this app has a page for (next.config.ts): that page's content at the /category/ URL.
  if (parts[0] === "category") {
    const hub = CATEGORY_ARCHIVE_HUBS[parts.join("/")];
    return hub ? resolve(hub.split("/")) : null;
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

/** Every post, vrat katha and page link (paged through the REST API), plus the archives built from lib/routes. */
export async function generateStaticParams() {
  const params = [
    ...allCategoryRoutes().map((c) => ({ path: c.path.split("/") })),
    { path: [NEWS.path] },
    ...allVratRoutes().map((v) => ({ path: [v.path] })),
    ...Object.keys(CATEGORY_ARCHIVE_HUBS).map((from) => ({ path: from.split("/") })),
  ];
  const seen = new Set([...params.map((p) => p.path.join("/").toLowerCase()), ...RESERVED_ROOT, "search"]);
  try {
    for (const { type, link } of await getAllLinks()) {
      const parts = localPath(link).split("/").filter(Boolean);
      // Mirrors resolve(): pages only at /<slug>, posts and katha at 1-2 segments, child kathas at 3.
      const ok =
        type === "pages" ? parts.length === 1 : parts.length === 1 || parts.length === 2 || (parts.length === 3 && parts[0] === "vrat-katha");
      const key = parts.join("/").toLowerCase();
      if (!ok || seen.has(key)) continue;
      seen.add(key);
      params.push({ path: parts });
    }
  } catch (error) {
    console.error("[beyond-zasya] generateStaticParams: WordPress links unavailable:", error instanceof Error ? error.message : error);
  }
  return params;
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ path: string[] }>;
  searchParams: SearchParams;
}): Promise<Metadata> {
  const { path } = await params;
  const resolved = await resolve(path);
  if (!resolved) return { title: "Page not found - BeyondZasya" };
  const { canonicalPath, wp } = wpUrlFor(resolved, path, await wpArchive(searchParams));
  return seoMetadata(canonicalPath, ownMetadata(resolved, canonicalPath), wp);
}

/**
 * The WordPress category archive this request came in as (set by the /category/ rewrites in next.config.ts), e.g.
 * "category/mythology/gods" or "category/mythology/gods/page/2". Null for a direct visit to the hub.
 */
async function wpArchive(searchParams: SearchParams): Promise<string | null> {
  const value = (await searchParams).wpArchive;
  return typeof value === "string" && /^category(\/[a-z0-9-]+)+(\/page\/\d+)?$/.test(value) ? value : null;
}

/**
 * The public canonical path and the WordPress URL Rank Math is asked about. Posts keep WordPress's own permalink
 * (and its percent-encoding); a category archive served by a hub keeps the archive's own URL, as on the live site.
 */
function wpUrlFor(resolved: Resolved, path: string[], archive: string | null = null): { canonicalPath: string; wp: string } {
  if (resolved.kind === "post" || resolved.kind === "vrat" || resolved.kind === "page") {
    return { canonicalPath: absoluteCanonical(toPublicUrls(resolved.post.link)), wp: resolved.post.link };
  }
  const canonicalPath = archive ? `/${archive}` : `/${path.map(decode).join("/")}`;
  return { canonicalPath, wp: wpLink(canonicalPath) };
}

/** The page's JSON-LD; it reads the request's query (wpArchive), so it streams in its own Suspense boundary. */
async function PageJsonLd({ resolved, path, searchParams }: { resolved: Resolved; path: string[]; searchParams: SearchParams }) {
  const { wp } = wpUrlFor(resolved, path, await wpArchive(searchParams));
  return <JsonLd wpUrl={wp} />;
}

/** Metadata built from this app's own data; its title is the fallback when WordPress has no title for the URL. */
function ownMetadata(resolved: Resolved, canonical: string): Metadata {
  if (resolved.kind === "category") {
    const copy = CATEGORY_COPY[resolved.route.slug];
    return {
      title: `${copy.title} - BeyondZasya`,
      description: stripTags(copy.desc),
      alternates: { canonical },
    };
  }
  if (resolved.kind === "vratCategory") {
    return {
      title: resolved.route.title,
      description: stripTags(resolved.route.desc),
      alternates: { canonical },
    };
  }
  if (resolved.kind === "news") {
    return {
      title: "न्यूज़ - BeyondZasya",
      description: "धर्म, संस्कृति और विरासत से जुड़ी ताज़ा खबरें।",
      alternates: { canonical },
    };
  }
  const { post } = resolved;
  const image = post.hero ?? post.image?.src;
  return {
    title: `${post.title} - BeyondZasya`,
    description: post.excerpt || undefined,
    alternates: { canonical },
    openGraph: {
      type: resolved.kind === "post" ? "article" : "website",
      title: post.title,
      description: post.excerpt || undefined,
      ...(image ? { images: [{ url: image }] } : {}),
    },
  };
}

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ path: string[] }>;
  searchParams: SearchParams;
}) {
  const { path } = await params;
  const resolved = await resolve(path);
  if (!resolved) notFound();

  return (
    <>
      {renderResolved(resolved, searchParams)}
      <Suspense fallback={null}>
        <PageJsonLd resolved={resolved} path={path} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

/** The page body for a resolved path. */
function renderResolved(resolved: Resolved, searchParams: SearchParams) {
  switch (resolved.kind) {
    case "category":
      return resolved.route.parent === null ? (
        <SectionHub route={resolved.route} />
      ) : (
        <CategoryListing route={resolved.route} searchParams={searchParams} />
      );
    case "vratCategory":
      return <VratArchive route={resolved.route} searchParams={searchParams} />;
    case "news":
      return <NewsArchive searchParams={searchParams} />;
    case "post":
      return <PostView post={resolved.post} />;
    case "vrat":
      return (
        <VratView post={resolved.post} />
      );
    case "page":
      return (
        <main id="main" className="flex-1 bg-white">
          <PageHero image={NEWS.hero} title={resolved.post.title} />
          <Container className="py-10">
            <ArticleBody html={resolved.post.content} />
          </Container>
          <Newsletter />
        </main>
      );
  }
}
