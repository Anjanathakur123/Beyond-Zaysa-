import { cache, Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CATEGORY_ARCHIVE_HUBS, isCategoryArchivePath } from "@/lib/category-archives";
import { CATEGORY_COPY } from "@/lib/category-copy";
import { localHref, type Lang } from "@/lib/english-path";
import { englishFor } from "@/lib/english-store";
import { getLang } from "@/lib/lang";
import { hindiOnlyTitle } from "@/lib/post-html";
import { NEWS_PAGE_COPY } from "@/lib/page-copy";
import { CATEGORY_ROUTES, NEWS, NOT_FOUND_SEGMENT, RESERVED_ROOT, allCategoryRoutes, allVratRoutes, localPath, toSitePath } from "@/lib/routes";
import { ITEM_TYPE, decode, isItem, resolvePath } from "@/lib/resolve-path";
import type { ItemKind, Resolved } from "@/lib/resolve-path";
import { homeCrumb } from "@/lib/breadcrumbs";
import { categoryName } from "@/lib/category-names";
import { pageJsonLd } from "@/lib/json-ld";
import { isReviewedEnglish } from "@/lib/reviewed-english";
import { resolveWithin } from "@/lib/safe";
import { SITE_COPY } from "@/lib/site-copy";
import { ENGLISH_UNAVAILABLE_COPY, STATE_COPY } from "@/lib/state-copy";
import { VRAT_COPY, VRAT_PAGE_COPY } from "@/lib/vrat-copy";
import { toTranslateProxyUrl } from "@/lib/translate-proxy";
import { getAllLinks, stripTags } from "@/lib/wordpress";
import type { FullPost } from "@/lib/wordpress";
import type { ItemType } from "@/lib/revalidate";
import { absoluteCanonical, englishMetadata, seoMetadata, toPublicUrls, withLanguages, wpLink } from "@/lib/seo";
import { MORE_BUTTON } from "../../_components/button-styles";
import { JsonLd, JsonLdScript } from "../../_components/JsonLd";
import { VratView } from "../../_components/VratView";
import { PostView } from "../../_components/PostView";
import { ArticleBody } from "../../_components/ArticleBody";
import { CategoryListing } from "../../_components/CategoryListing";
import { SectionHub } from "../../_components/SectionHub";
import { NewsArchive } from "../../_components/NewsArchive";
import { VratArchive } from "../../_components/VratArchive";
import { PageHero } from "../../_components/PageHero";
import { Container } from "../../_components/SectionHeading";
import { Newsletter } from "../../_components/Newsletter";
import { NotFoundView } from "../../_components/NotFoundView";
import { StateError } from "../../_components/StateViews";

/**
 * Every catch-all path depends on `params`: even which page renders (article, archive, vrat, 404) is decided from
 * the URL, so there's no URL-independent shell to show. Blocking here also keeps unknown paths a real HTTP 404
 * (notFound() inside a streamed Suspense boundary would answer 200), so resolvePath() and its notFound() stay here, above
 * every boundary. Only the list inside an archive page (category, news, vrat category, "और लेख") streams, behind a
 * list-shaped skeleton, and so does the English article (read from the store). Known paths are prerendered via
 * generateStaticParams. One page serves both languages: /<path>/ (lang "hi", through proxy.ts) and /en/<path>/.
 */
export const instant = false;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** The archives built from lib/routes, in both languages, and the 404 segment proxy.ts rewrites unknown URLs to. */
function archiveParams(): { path: string[] }[] {
  return [
    ...allCategoryRoutes().map((c) => ({ path: c.path.split("/") })),
    { path: [NEWS.path] },
    ...allVratRoutes().map((v) => ({ path: [v.path] })),
    { path: [NOT_FOUND_SEGMENT] },
  ];
}

/**
 * Hindi: the archives, the /category/ archives served here, and every post, vrat katha and page link (paged through
 * the REST API). English: the archives only; an English item renders on its first visit (most have no English yet).
 */
export async function generateStaticParams({ params: { lang } }: { params: { lang: string } }) {
  if (lang !== "hi") return archiveParams();
  const params = [...archiveParams(), ...Object.keys(CATEGORY_ARCHIVE_HUBS).map((from) => ({ path: from.split("/") }))];
  const seen = new Set([...params.map((p) => p.path.join("/").toLowerCase()), ...RESERVED_ROOT, "search"]);
  try {
    for (const { type, link } of await getAllLinks()) {
      const parts = localPath(link).split("/").filter(Boolean);
      // Mirrors resolvePath(): pages only at /<slug>, posts and katha at 1-2 segments, child kathas at 3.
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

type Params = Promise<{ lang: string; path: string[] }>;

/** The page at this path, asked once per request for the metadata and the page (keyed by the path, as JSON). */
const resolveOnce = cache((pathKey: string) => resolvePath(JSON.parse(pathKey) as string[]));

/** The English item, null when it has none yet, or the failure; asked once per request for the metadata and the page. */
const englishResult = cache((post: FullPost, type: ItemType) => englishFor(post, type));

export async function generateMetadata({ params, searchParams }: { params: Params; searchParams: SearchParams }): Promise<Metadata> {
  const lang = await getLang();
  const { path } = await params;
  const resolved = await resolveOnce(JSON.stringify(path));
  // No robots here: Next adds its own noindex to every 404, and a second tag would only repeat it.
  if (!resolved) return { title: SITE_COPY[lang].notFound.metaTitle };
  // /category/ archives are Hindi only, so only the Hindi page reads wpArchive.
  return lang === "en" ? englishPageMetadata(resolved, path) : hindiMetadata(resolved, path, await wpArchive(searchParams));
}

/**
 * How long a Hindi page's head waits for the English store before it leaves hreflang out. The head is made per request
 * (it reads ?wpArchive), so a slow or hanging store must not hold up the Hindi page; the read keeps running and fills
 * its cache, so the next visit has the answer at once.
 */
const HINDI_TWIN_WAIT_MS = 1500;

/**
 * True when the page has an English twin: always for an archive (its English version is complete), except one at a
 * /category/ URL, which is Hindi only (see isCategoryArchivePath); for an item only when its English is reviewed
 * (lib/reviewed-english.ts) and its current Hindi text has English (a store failure or a slow answer counts as none), so a search engine is never pointed at a page that isn't
 * there or at the "not yet available" one.
 */
async function hasEnglishTwin(resolved: Resolved, path: string[]): Promise<boolean> {
  if (!isItem(resolved)) return !isCategoryArchivePath(path);
  if (!isReviewedEnglish(resolved.post.link)) return false;
  const result = await resolveWithin(englishResult(resolved.post, ITEM_TYPE[resolved.kind]), HINDI_TWIN_WAIT_MS, { ok: false });
  return result.ok && result.data !== null;
}

/** The Hindi page's head: Rank Math's, with this app's own metadata as the fallback, and hreflang when it has an English twin. `archive`: see wpArchive(). */
async function hindiMetadata(resolved: Resolved, path: string[], archive: string | null): Promise<Metadata> {
  const { canonicalPath, wp } = wpUrlFor(resolved, path, archive);
  const metadata = await seoMetadata(canonicalPath, ownMetadata(resolved, canonicalPath, "hi"), wp);
  return withLanguages(metadata, canonicalPath, await hasEnglishTwin(resolved, path));
}

/**
 * The English page's head: its own indexable one (self canonical, hreflang) for an archive, and for an item that has
 * reviewed English; one nobody has reviewed is noindex, without hreflang. An item without English yet (or whose English can't be read right now) points search engines at the Hindi
 * page and stays out of the index, with the English title of the notice it shows.
 */
async function englishPageMetadata(resolved: Resolved, path: string[]): Promise<Metadata> {
  const { canonicalPath } = wpUrlFor(resolved, path);
  if (!isItem(resolved)) {
    const { title, description } = ownMetadata(resolved, canonicalPath, "en");
    return englishMetadata({ path: canonicalPath, title, description });
  }
  const { post, kind } = resolved;
  const result = await englishResult(post, ITEM_TYPE[kind]);
  if (!result.ok || !result.data) {
    const notice = result.ok
      ? { title: ENGLISH_UNAVAILABLE_COPY.title, description: ENGLISH_UNAVAILABLE_COPY.message }
      : { title: STATE_COPY.en.errorTitle, description: STATE_COPY.en.errorHint };
    return {
      title: `${notice.title} - BeyondZasya`,
      description: notice.description,
      alternates: { canonical: absoluteCanonical(post.link) },
      robots: { index: false },
    };
  }
  const { title, excerpt, hero, image } = result.data;
  const metadata = englishMetadata({
    path: canonicalPath,
    title: `${title} - BeyondZasya`,
    description: excerpt,
    image: hero ?? image?.src,
    type: kind === "post" ? "article" : "website",
  });
  if (isReviewedEnglish(post.link)) return metadata;
  return { ...metadata, alternates: { canonical: metadata.alternates?.canonical }, robots: { index: false, follow: true } };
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
function ownMetadata(resolved: Resolved, canonical: string, lang: Lang): Metadata {
  if (resolved.kind === "category") {
    const copy = CATEGORY_COPY[lang][resolved.route.slug];
    return {
      title: `${copy.title} - BeyondZasya`,
      description: stripTags(copy.desc),
      alternates: { canonical },
    };
  }
  if (resolved.kind === "vratCategory") {
    const copy = VRAT_COPY[lang][resolved.route.path];
    return {
      title: copy.title,
      description: stripTags(copy.desc),
      alternates: { canonical },
    };
  }
  if (resolved.kind === "news") {
    return { ...NEWS_PAGE_COPY[lang].meta, alternates: { canonical } };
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

/** An English archive's JSON-LD: its name and trail are the ones the page shows. */
function archiveJsonLd(resolved: Exclude<Resolved, { post: FullPost }>, path: string[]) {
  const { canonicalPath } = wpUrlFor(resolved, path);
  const crumbs = [homeCrumb("en")];
  let name: string;
  if (resolved.kind === "category") {
    const { slug, parent } = resolved.route;
    name = CATEGORY_COPY.en[slug].title;
    if (parent) {
      const pillar = CATEGORY_ROUTES[parent];
      crumbs.push({ label: CATEGORY_COPY.en[pillar.slug].title, href: localHref(`/${pillar.path}/`, "en") });
      name = categoryName(slug, "en", name, "title");
    }
  } else if (resolved.kind === "vratCategory") {
    crumbs.push({ label: VRAT_PAGE_COPY.en.hub.name, href: localHref("/vrat-katha/", "en") });
    name = VRAT_COPY.en[resolved.route.path].tab;
  } else {
    name = NEWS_PAGE_COPY.en.name;
  }
  const { description } = ownMetadata(resolved, canonicalPath, "en");
  return pageJsonLd({ type: "CollectionPage", path: canonicalPath, name, description, crumbs });
}

/** /<lang>/__404/: where proxy.ts sends a URL it knows doesn't exist. */
function isNotFoundPath(path: string[]): boolean {
  return path.length === 1 && path[0] === NOT_FOUND_SEGMENT;
}

/** Sets the 404 status: thrown inside a Suspense boundary while /<lang>/__404/ is prerendered (see Page). */
function NotFoundStatus(): never {
  notFound();
}

export default async function Page({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const lang = await getLang();
  const { path } = await params;
  // A notFound() thrown above every boundary only reaches the HTML after hydration (the server HTML is an empty shell),
  // and a rendered page keeps status 200 whatever the proxy's rewrite said. Thrown inside a boundary during the
  // prerender (both /<lang>/__404/ are in generateStaticParams), it stores status 404 and keeps the HTML around it: the
  // language's root layout with the 404 page as the boundary's fallback. On the client the same not-found page shows.
  if (isNotFoundPath(path)) {
    return (
      <Suspense fallback={<NotFoundView lang={lang} />}>
        <NotFoundStatus />
      </Suspense>
    );
  }
  const resolved = await resolveOnce(JSON.stringify(path));
  if (!resolved) notFound();

  if (lang === "en" && (resolved.kind === "post" || resolved.kind === "vrat" || resolved.kind === "page")) {
    return (
      <Suspense fallback={null}>
        <EnglishItem post={resolved.post} kind={resolved.kind} />
      </Suspense>
    );
  }
  if (lang === "en") {
    return (
      <>
        {renderResolved(resolved, searchParams, lang)}
        {!isItem(resolved) && <JsonLdScript data={archiveJsonLd(resolved, path)} />}
      </>
    );
  }
  return (
    <>
      {renderResolved(resolved, searchParams, lang)}
      <Suspense fallback={null}>
        <PageJsonLd resolved={resolved} path={path} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

/** The English version of an article, vrat katha or page, rendered by the same view as the Hindi one. */
function EnglishView({ post, kind }: { post: FullPost; kind: ItemKind }) {
  if (kind === "post") return <PostView post={post} lang="en" />;
  if (kind === "vrat") return <VratView post={post} />;
  return (
    <>
      <WpPage post={post} />
      <JsonLdScript data={pageJsonLd({ type: "WebPage", path: post.link, name: post.title, description: post.excerpt })} />
    </>
  );
}

/**
 * The item in English; a notice with the way onward when it has no English yet; or, when the store can't be read
 * right now, the error state with a link to the Hindi page. The failure is decided here, inside the boundary, so the
 * next visit asks again.
 */
async function EnglishItem({ post, kind }: { post: FullPost; kind: ItemKind }) {
  const result = await englishResult(post, ITEM_TYPE[kind]);
  if (result.ok) return result.data ? <EnglishView post={result.data} kind={kind} /> : <EnglishUnavailable post={post} />;
  // Request-time only: keeps a failed read out of the prerendered shell (and so out of the saved page).
  await connection();
  return (
    <main id="main" className="flex-1 bg-bz-cream py-20">
      <Container className="flex flex-col items-center gap-4 text-center">
        <StateError lang="en" />
        <Link href={toSitePath(post.link)} className={MORE_BUTTON}>
          {ENGLISH_UNAVAILABLE_COPY.readHindi}
        </Link>
      </Container>
    </main>
  );
}

/** Not an error: the article just hasn't been translated yet (it is made when the post is saved in WordPress). */
function EnglishUnavailable({ post }: { post: FullPost }) {
  return (
    <main id="main" className="flex-1 bg-bz-cream py-20">
      <Container className="flex flex-col items-center gap-4 text-center">
        <h1 className="m-0 font-hz-display text-2xl font-normal text-bz-brown">{ENGLISH_UNAVAILABLE_COPY.title}</h1>
        <p lang="hi" className="m-0 text-[17px] leading-[1.6] text-hz-body">
          {hindiOnlyTitle(post.title)}
        </p>
        <p className="m-0 max-w-[560px] text-[17px] leading-[1.6] text-hz-body">{ENGLISH_UNAVAILABLE_COPY.message}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <a href={toTranslateProxyUrl(absoluteCanonical(post.link))} rel="noopener" className={MORE_BUTTON}>
            {ENGLISH_UNAVAILABLE_COPY.readWithGoogleTranslate}
          </a>
          <Link href={toSitePath(post.link)} className={MORE_BUTTON}>
            {ENGLISH_UNAVAILABLE_COPY.readHindi}
          </Link>
        </div>
      </Container>
    </main>
  );
}

/** A plain WordPress page: its title over the banner, then its body. */
function WpPage({ post }: { post: FullPost }) {
  return (
    <main id="main" className="flex-1 bg-white">
      <PageHero image={NEWS.hero} title={post.title} />
      <Container className="py-10">
        <ArticleBody html={post.content} />
      </Container>
      <Newsletter />
    </main>
  );
}

/** The page body for a resolved path. */
function renderResolved(resolved: Resolved, searchParams: SearchParams, lang: Lang) {
  switch (resolved.kind) {
    case "category":
      return resolved.route.parent === null ? (
        <SectionHub route={resolved.route} lang={lang} />
      ) : (
        <CategoryListing route={resolved.route} searchParams={searchParams} lang={lang} />
      );
    case "vratCategory":
      return <VratArchive route={resolved.route} searchParams={searchParams} lang={lang} />;
    case "news":
      return <NewsArchive searchParams={searchParams} lang={lang} />;
    case "post":
      return <PostView post={resolved.post} />;
    case "vrat":
      return <VratView post={resolved.post} />;
    case "page":
      return <WpPage post={resolved.post} />;
  }
}
