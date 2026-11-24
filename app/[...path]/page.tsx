import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { extractElementorArticle } from "@/lib/article";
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
  getPageBySlug,
  getPostBySlug,
  getRecentLinks,
  getVratBySlug,
  stripTags,
} from "@/lib/wordpress";
import type { FullPost } from "@/lib/wordpress";
import { ArticleView } from "../_components/ArticleView";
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
 * (notFound() inside a streamed Suspense boundary would answer 200). Known paths are prerendered via
 * generateStaticParams.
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
 * One resolver for every dynamic path:
 *  1 segment  -> pillar archive | news archive | vrat katha | WP page | null
 *  2 segments -> sub-category archive (checked first) | post whose permalink matches | null
 */
async function resolve(segments: string[]): Promise<Resolved | null> {
  const parts = segments.map(decode);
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
    return null;
  }
  if (parts.length === 2) {
    if (parts[0] === "vrat-katha") {
      const vrat = await getVratBySlug(parts[1]);
      return vrat ? { kind: "vrat", post: vrat } : null;
    }
    const route = getCategoryRoute(parts.join("/"));
    if (route) return { kind: "category", route };
    const post = await getPostBySlug(parts[1]);
    if (!post) return null;
    // Only serve the post at its real permalink (the category segment must match).
    if (decode(localPath(post.link)).toLowerCase() !== `/${parts.join("/")}`.toLowerCase()) return null;
    return { kind: "post", post };
  }
  return null;
}

export async function generateStaticParams() {
  const params = [
    ...allCategoryRoutes().map((c) => ({ path: c.path.split("/") })),
    { path: [NEWS.path] },
    ...allVratRoutes().map((v) => ({ path: [v.path] })),
  ];
  try {
    const links = await getRecentLinks(20);
    for (const link of links) {
      const parts = localPath(link).split("/").filter(Boolean);
      if (parts.length === 1 || parts.length === 2) params.push({ path: parts });
    }
  } catch (error) {
    console.error("[beyond-zasya] generateStaticParams: recent posts unavailable:", error instanceof Error ? error.message : error);
  }
  return params;
}

export async function generateMetadata({ params }: { params: Promise<{ path: string[] }> }): Promise<Metadata> {
  const { path } = await params;
  const resolved = await resolve(path);
  if (!resolved) return { title: "Page not found - BeyondZasya" };
  const canonical = `/${path.map(decode).join("/")}`;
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
      return <ArticleView kind="post" post={resolved.post} body={resolved.post.content} />;
    case "vrat":
      return (
        <ArticleView kind="vrat" post={resolved.post} body={extractElementorArticle(resolved.post.content)} />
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
