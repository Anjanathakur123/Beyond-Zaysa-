/**
 * The JSON-LD of the English pages, built from what each page already shows. Hindi pages use Rank Math's blocks instead
 * (app/_components/JsonLd.tsx). Pure: every URL is the public one, under /en/.
 */
import { authorPath } from "./authors";
import { homeCrumb, type Crumb } from "./breadcrumbs";
import { hindiOnlyTitle } from "./post-html";
import { SITE_ORIGIN } from "./routes";
import { absoluteCanonical, defaultShareImage, englishUrl } from "./seo";
import type { FullPost } from "./wordpress";

const ORGANIZATION = { "@type": "Organization", "@id": `${SITE_ORIGIN}/#organization`, name: "Beyond Zasya", url: `${SITE_ORIGIN}/` };

const graph = (...nodes: object[]) => ({ "@context": "https://schema.org", "@graph": nodes });

/** The visible trail (links already made for English), then the page itself. */
function breadcrumbList(crumbs: Crumb[], name: string, url: string) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [...crumbs.map((c) => ({ name: c.label, item: absoluteCanonical(c.href) })), { name, item: url }].map(
      (step, i) => ({ "@type": "ListItem", position: i + 1, ...step }),
    ),
  };
}

/** A WordPress date as ISO 8601 with a timezone (WordPress runs on UTC and sends none); undefined when empty. */
function isoDate(date: string): string | undefined {
  if (!date) return undefined;
  return /(Z|[+-]\d\d:\d\d)$/.test(date) ? date : `${date}+00:00`;
}

/**
 * The article's image as an encoded absolute URL, as og:image has it (WordPress sends Hindi file names unencoded;
 * what is already encoded stays as it is). The default share image when there is none or it isn't a URL.
 */
function imageUrl(src: string | null | undefined): string {
  if (src) {
    try {
      return new URL(src, SITE_ORIGIN).href;
    } catch {
      /* not a URL: use the default */
    }
  }
  return defaultShareImage().url;
}

/** An English article or vrat katha. `post` is the translated item; `crumbs` is the trail its page shows. */
export function articleJsonLd({ post, kind, crumbs }: { post: FullPost; kind: "post" | "vrat"; crumbs: Crumb[] }) {
  const url = englishUrl(post.link);
  const headline = hindiOnlyTitle(post.title);
  // The katha type has no author in WordPress, and the site account's posts have no byline: the site is the author.
  const author = post.author
    ? { "@type": "Person", name: post.author.name, url: englishUrl(authorPath(post.author.slug)) }
    : ORGANIZATION;
  return graph(
    {
      "@type": kind === "post" ? "BlogPosting" : "Article",
      "@id": `${url}#article`,
      headline,
      description: post.excerpt || undefined,
      image: imageUrl(post.hero ?? post.image?.src),
      datePublished: isoDate(post.date),
      dateModified: isoDate(post.modified),
      inLanguage: "en",
      url,
      mainEntityOfPage: url,
      author,
      publisher: ORGANIZATION,
    },
    breadcrumbList(crumbs, headline, url),
  );
}

/** Any other English page. `path` is its Hindi path (or link); `crumbs` is the trail before the page itself. */
export function pageJsonLd({
  type,
  path,
  name,
  description,
  crumbs = [homeCrumb("en")],
  extra,
}: {
  type: "WebPage" | "CollectionPage" | "AboutPage" | "ContactPage" | "ProfilePage";
  path: string;
  name: string;
  description?: string | null;
  crumbs?: Crumb[];
  extra?: object;
}) {
  const url = englishUrl(path);
  return graph(
    { "@type": type, "@id": `${url}#webpage`, name, description: description || undefined, url, inLanguage: "en", ...extra },
    breadcrumbList(crumbs, name, url),
  );
}

/** The English home page: the site and who publishes it. */
export function homeJsonLd() {
  const url = englishUrl("/");
  return graph(
    { "@type": "WebSite", "@id": `${url}#website`, name: "Beyond Zasya", url, inLanguage: "en", publisher: { "@id": ORGANIZATION["@id"] } },
    ORGANIZATION,
  );
}
